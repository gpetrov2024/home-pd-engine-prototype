import { create } from 'zustand'
import { createJSONStorage, persist } from 'zustand/middleware'
import type { Id, IsoDate, Order } from '@/contracts/domain'
import { addDaysIso } from '@/engine/clock'
import { emit, on } from '@/engine/events'
import { useSimulation } from '@/engine/simulation'
import { activeBooked } from './booked'
import { deliveryStatus } from './pinpoint'

/**
 * VANTIVE INBOX (simulated, owner: Davin)
 *
 * What the simulated Vantive systems remember about each incoming order: when
 * it arrived, whether the nurse approved the trip (travel orders only), and
 * whether the specialist sent it. Travel orders come from the Global Travel
 * Club, reorders from JD Edwards. The trip and the order themselves stay with
 * MyPD and are read through its API (GET /api/trips/:id and /api/orders/:id).
 *
 * Only this module's mock handlers read and write this. Kept in sessionStorage
 * so it survives "Switch account", and cleared on 'demo.reset'.
 */
export interface InboxEntry {
  orderId: Id
  kind: Order['kind']
  patientId: Id
  /** Travel orders only. */
  tripId?: Id
  receivedOn: IsoDate
  approvedBy?: Id
  approvedOn?: IsoDate
  sentOn?: IsoDate
  /** The delivery date, kept when the order is sent so Pinpoint can track it. */
  deliverOn?: IsoDate
  /** Quantities the specialist sent, by SKU, if they changed any. */
  sentQuantities?: Record<string, number>
}

interface VantiveInboxState {
  inbox: InboxEntry[]
  /** When the ?state=sample order was sent, so its confirmation stays after a refresh. */
  sampleSentOn?: IsoDate
}

const initial: VantiveInboxState = { inbox: [] }

export const useTravelClub = create<VantiveInboxState>()(
  persist(() => initial, {
    name: 'pd-demo-travel-club',
    storage: createJSONStorage(() => sessionStorage),
    // Version 0 (#31) only held travel orders.
    version: 1,
    migrate: (stored, version) => {
      const state = stored as VantiveInboxState
      if (version >= 1) return state
      return { ...state, inbox: state.inbox.map((e) => ({ ...e, kind: 'travel' as const })) }
    },
  }),
)

const today = () => useSimulation.getState().date

/** Patients who placed a reorder in MyPD during the demo. */
export const reorderedPatients = () =>
  useTravelClub
    .getState()
    .inbox.filter((e) => e.kind === 'reorder')
    .map((e) => e.patientId)

function receive(entry: Omit<InboxEntry, 'receivedOn'>): void {
  useTravelClub.setState((s) =>
    s.inbox.some((e) => e.orderId === entry.orderId)
      ? s
      : { inbox: [...s.inbox, { ...entry, receivedOn: today() }] },
  )
}

on('trip.requested', ({ tripId, patientId, orderId }) =>
  receive({ orderId, kind: 'travel', patientId, tripId }),
)

on('reorder.confirmed', ({ orderId, patientId }) =>
  receive({ orderId, kind: 'reorder', patientId }),
)

on('trip.approved', ({ tripId, approvedBy }) => {
  useTravelClub.setState((s) => ({
    inbox: s.inbox.map((e) =>
      e.tripId === tripId ? { ...e, approvedBy, approvedOn: today() } : e,
    ),
  }))
})

// Each night, simulated Pinpoint tells everyone which deliveries moved on.
on('sim.day.advanced', ({ date }) => {
  const yesterday = addDaysIso(date, -1)
  const tracked = [
    ...useTravelClub.getState().inbox.flatMap((e) =>
      e.sentOn && e.deliverOn
        ? [
            {
              orderId: e.orderId,
              patientId: e.patientId,
              kind: e.kind,
              deliverOn: e.deliverOn,
              sentOn: e.sentOn,
            },
          ]
        : [],
    ),
    ...activeBooked(reorderedPatients()).map((b) => ({
      orderId: b.order.id,
      patientId: b.order.patientId,
      kind: b.order.kind,
      deliverOn: b.order.deliveryWindow.date,
      sentOn: b.sentOn,
    })),
  ]
  for (const t of tracked) {
    const before = deliveryStatus(t.kind, t.deliverOn, t.sentOn, yesterday)
    const now = deliveryStatus(t.kind, t.deliverOn, t.sentOn, date)
    if (now !== before)
      emit('delivery.updated', { orderId: t.orderId, patientId: t.patientId, status: now })
  }
})

on('demo.reset', () => useTravelClub.setState(initial, true))

export function findEntry(orderId: Id): InboxEntry | undefined {
  return useTravelClub.getState().inbox.find((e) => e.orderId === orderId)
}

export function markSent(
  orderId: Id,
  date: IsoDate,
  deliverOn: IsoDate,
  quantities: Record<string, number>,
): InboxEntry | undefined {
  useTravelClub.setState((s) => ({
    inbox: s.inbox.map((e) =>
      e.orderId === orderId ? { ...e, sentOn: date, deliverOn, sentQuantities: quantities } : e,
    ),
  }))
  const entry = findEntry(orderId)
  if (entry) emit('delivery.updated', { orderId, patientId: entry.patientId, status: 'confirmed' })
  return entry
}

export function markSampleSent(date: IsoDate): void {
  useTravelClub.setState({ sampleSentOn: date })
}
