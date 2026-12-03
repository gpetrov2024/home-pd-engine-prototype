import { create } from 'zustand'
import { createJSONStorage, persist } from 'zustand/middleware'
import { addDays, format, parseISO } from 'date-fns'
import type {
  CarePartner,
  Consent,
  DeliveryWindow,
  Id,
  IsoDate,
  Order,
  OrderLine,
  SupplyForecast,
  Trip,
  Address,
} from '@/contracts/domain'
import { emit, on } from '@/engine/events'
import {
  consents as seedConsents,
  DELIVERY_DAYS,
  homeAddresses,
  patients,
  SUPPLY_ITEMS,
  supplyForecast,
} from '@/mocks/seed'

/**
 * MYPD MOCK SERVER STATE (owner: Dylan). What the simulated systems remember
 * after a patient changes something: sharing choices (simulated Purview),
 * their care partner, supply orders (simulated JD Edwards) and trip requests
 * (simulated Global Travel Club).
 *
 * Only the MyPD mock API handlers read and write this. Screens go through the
 * API, like they would with a real backend. Kept in sessionStorage so it
 * survives "Switch account", and cleared on 'demo.reset'.
 */
interface MyPDServerState {
  /** Sharing choices changed during the demo, by patient id. */
  consents: Record<Id, Consent>
  /** Orders placed in MyPD during the demo. */
  orders: Order[]
  /** Counter for readable, repeatable ids (order-1, order-2, ...). */
  nextOrder: number
  /** Trips requested in MyPD during the demo. */
  trips: Trip[]
  /** Care partners added or removed in the demo, by patient id. null means removed. */
  carePartners: Record<Id, CarePartner | null>
}

const initial: MyPDServerState = {
  consents: {},
  orders: [],
  nextOrder: 1,
  trips: [],
  carePartners: {},
}

export const useMyPDServer = create<MyPDServerState>()(
  persist(() => initial, {
    name: 'pd-demo-mypd',
    storage: createJSONStorage(() => sessionStorage),
  }),
)

on('demo.reset', () => useMyPDServer.setState(initial, true))

// The nurse approves the trip and its airline letter together in the clinic.
// Only a trip still waiting moves, so a later status is never undone.
on('trip.approved', ({ tripId }) => {
  useMyPDServer.setState((s) => ({
    trips: s.trips.map((t) =>
      t.id === tripId && t.status === 'requested'
        ? { ...t, status: 'approved', airlineLetterReady: true }
        : t,
    ),
  }))
})

/** The patient's care partner: any change in the demo, else the seed. */
export function currentCarePartner(patientId: Id): CarePartner | undefined {
  const { carePartners } = useMyPDServer.getState()
  if (patientId in carePartners) return carePartners[patientId] ?? undefined
  return patients.find((p) => p.id === patientId)?.carePartner
}

/**
 * Adds or changes the care partner (J2-B1-d). Adding one is the patient's
 * consent to share with them, so sharing turns on. Removing one turns it off.
 */
export function saveCarePartner(
  patientId: Id,
  carePartner: CarePartner | null,
  date: IsoDate,
): Consent | undefined {
  if (!patients.some((p) => p.id === patientId)) return undefined
  useMyPDServer.setState((s) => ({
    carePartners: { ...s.carePartners, [patientId]: carePartner },
  }))
  const consent = saveConsent(patientId, { shareWithCarePartner: carePartner !== null }, date)
  // The clinic, the Vantive console and Under the hood show the care partner too.
  emit('carePartner.changed', { patientId, carePartner, date })
  return consent
}

/** The patient's current sharing choices: any change in the demo, else the seed. */
export function currentConsent(patientId: Id): Consent | undefined {
  return (
    useMyPDServer.getState().consents[patientId] ??
    seedConsents.find((c) => c.patientId === patientId)
  )
}

export function saveConsent(
  patientId: Id,
  change: Partial<Pick<Consent, 'shareWithEngine' | 'shareWithCarePartner'>>,
  date: IsoDate,
): Consent | undefined {
  const now = currentConsent(patientId)
  if (!now) return undefined
  const next: Consent = { ...now, ...change, updatedOn: date }
  useMyPDServer.setState((s) => ({ consents: { ...s.consents, [patientId]: next } }))
  return next
}

// ---- Supplies and reorders ----

const addDaysIso = (date: IsoDate, n: number) => format(addDays(parseISO(date), n), 'yyyy-MM-dd')

/** A reorder covers this many days, sized from the prescription. */
export const REORDER_DAYS = DELIVERY_DAYS

/** The suggested reorder: a month of each item, sized from the prescription. */
export function suggestedReorder(patientId: Id): OrderLine[] {
  const patient = patients.find((p) => p.id === patientId)
  const bagsPerNight = patient?.prescription.bagsPerNight ?? 3
  return [
    { ...SUPPLY_ITEMS.bags, quantity: REORDER_DAYS * bagsPerNight },
    { ...SUPPLY_ITEMS.cassettes, quantity: REORDER_DAYS },
    { ...SUPPLY_ITEMS.drainBags, quantity: REORDER_DAYS },
  ]
}

/** Delivery times the simulated JD Edwards offers: the next 3 days, morning or afternoon. */
export function deliveryWindows(asOf: IsoDate): DeliveryWindow[] {
  return [1, 2, 3].flatMap((n) =>
    (['morning', 'afternoon'] as const).map((slot) => ({ date: addDaysIso(asOf, n), slot })),
  )
}

const reordersFor = (patientId: Id) =>
  useMyPDServer.getState().orders.filter((o) => o.patientId === patientId && o.kind === 'reorder')

/**
 * The supply estimate with MyPD orders included: a placed reorder books the next
 * delivery and stops the reorder suggestion, and once it arrives the days left go up.
 */
export function currentSupply(patientId: Id, asOf: IsoDate): SupplyForecast | undefined {
  const base = supplyForecast(patientId, asOf)
  if (!base) return undefined
  const placed = reordersFor(patientId).filter((o) => o.placedOn <= asOf)
  if (placed.length === 0) return base

  const arrived = placed.filter((o) => o.deliveryWindow.date <= asOf).length
  const extra = arrived * REORDER_DAYS
  const waiting = placed.find((o) => o.deliveryWindow.date > asOf)
  const items = base.items.map((item) => ({
    ...item,
    daysLeft: item.daysLeft + extra,
    onHand: item.onHand + extra * item.usedPerNight,
  }))
  const { nextDeliveryOn: _seedDelivery, ...rest } = base
  const nextDeliveryOn = waiting?.deliveryWindow.date ?? base.nextDeliveryOn
  return {
    ...rest,
    items,
    daysLeft: base.daysLeft + extra,
    reorderSuggested: waiting ? false : base.reorderSuggested && base.daysLeft + extra <= 14,
    ...(nextDeliveryOn ? { nextDeliveryOn } : {}),
  }
}

/** The order waiting to be delivered, if any. */
export function pendingReorder(patientId: Id, asOf: IsoDate): Order | undefined {
  return reordersFor(patientId).find((o) => o.placedOn <= asOf && o.deliveryWindow.date > asOf)
}

export function placeReorder(
  patientId: Id,
  window: DeliveryWindow,
  placedOn: IsoDate,
): Order | undefined {
  const deliverTo = homeAddresses[patientId]
  if (!deliverTo) return undefined
  const { nextOrder } = useMyPDServer.getState()
  const order: Order = {
    id: `order-${nextOrder}`,
    patientId,
    kind: 'reorder',
    lines: suggestedReorder(patientId),
    placedOn,
    deliveryWindow: window,
    deliverTo,
    status: 'placed',
  }
  useMyPDServer.setState((s) => ({ orders: [...s.orders, order], nextOrder: s.nextOrder + 1 }))
  return order
}

export function findOrder(orderId: Id): Order | undefined {
  return useMyPDServer.getState().orders.find((o) => o.id === orderId)
}

// ---- Trips ----

/** Extra nights of supplies on a trip, in case of a delay. */
export const TRIP_SPARE_NIGHTS = 2

/** Travel supplies sized from the prescription: every night away plus spares. */
export function tripSupplies(patientId: Id, nights: number): OrderLine[] {
  const patient = patients.find((p) => p.id === patientId)
  const bagsPerNight = patient?.prescription.bagsPerNight ?? 3
  const n = nights + TRIP_SPARE_NIGHTS
  return [
    { ...SUPPLY_ITEMS.bags, quantity: n * bagsPerNight },
    { ...SUPPLY_ITEMS.cassettes, quantity: n },
    { ...SUPPLY_ITEMS.drainBags, quantity: n },
  ]
}

export function tripsFor(patientId: Id): Trip[] {
  return useMyPDServer.getState().trips.filter((t) => t.patientId === patientId)
}

export function findTrip(tripId: Id): Trip | undefined {
  return useMyPDServer.getState().trips.find((t) => t.id === tripId)
}

/** Saves the trip and its pre-filled travel order, delivered to the destination before arrival. */
export function requestTrip(input: {
  patientId: Id
  label: string
  destination: Address
  departOn: IsoDate
  returnOn: IsoDate
  nights: number
  placedOn: IsoDate
}): { trip: Trip; order: Order } {
  const { nextOrder, trips } = useMyPDServer.getState()
  const tripId = `trip-${trips.length + 1}`
  const order: Order = {
    id: `order-${nextOrder}`,
    patientId: input.patientId,
    kind: 'travel',
    lines: tripSupplies(input.patientId, input.nights),
    placedOn: input.placedOn,
    deliveryWindow: { date: input.departOn, slot: 'morning' },
    deliverTo: input.destination,
    status: 'placed',
    tripId,
  }
  const trip: Trip = {
    id: tripId,
    patientId: input.patientId,
    label: input.label,
    destination: input.destination,
    departOn: input.departOn,
    returnOn: input.returnOn,
    status: 'requested',
    orderId: order.id,
    airlineLetterReady: false,
  }
  useMyPDServer.setState((s) => ({
    orders: [...s.orders, order],
    nextOrder: s.nextOrder + 1,
    trips: [...s.trips, trip],
  }))
  return { trip, order }
}
