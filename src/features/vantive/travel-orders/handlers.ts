import { delay, http, HttpResponse } from 'msw'
import { z } from 'zod'
import type { Id, IsoDate, Order, Trip } from '@/contracts/domain'
import { OrderSchema, TripSchema } from '@/contracts/schemas'
import { addDaysIso, DEMO_START_DATE, daysBetween } from '@/engine/clock'
import {
  DELIVERY_DAYS,
  mariaTripIdea,
  NURSE_ID,
  staff,
  SUPPLY_ITEMS,
  supplyForecast,
} from '@/mocks/seed'
import { findPatient } from '@/mocks/views'
import { ORDERS_URL, type ConsoleOrder } from './api'
import { activeBooked, findBooked, type BookedReorder } from './booked'
import { deliveryDates, deliveryStatus } from './pinpoint'
import {
  findEntry,
  markSampleSent,
  markSent,
  reorderedPatients,
  useTravelClub,
  type InboxEntry,
} from './store'

/**
 * VANTIVE ORDERS (simulated Global Travel Club, JD Edwards and Pinpoint; owner: Davin)
 *
 * GET  /api/vantive/orders            incoming travel orders and reorders, soonest delivery first
 * POST /api/vantive/orders/:id/send   the specialist sends one (a travel order only once the nurse approved it)
 *
 * Trips and orders placed in MyPD come from MyPD's API, so this file never
 * reads another area's internals. Reorders booked before the demo come from booked.ts.
 */

const staffName = (id: Id) => staff.find((s) => s.id === id)?.name ?? 'The care team'

/**
 * The patient's next home delivery that falls on or after the trip starts. If it
 * lands during the trip, it moves to the day after the patient gets home.
 */
function homeDeliveryFor(patientId: Id, trip: Trip, asOf: IsoDate): ConsoleOrder['homeDelivery'] {
  let next = supplyForecast(patientId, asOf)?.nextDeliveryOn
  if (!next) return null
  while (next < trip.departOn) next = addDaysIso(next, DELIVERY_DAYS)
  const clashes = next <= trip.returnOn
  return { on: next, movesTo: clashes ? addDaysIso(trip.returnOn, 1) : null }
}

function delivery(order: Order, sentOn: IsoDate | undefined, asOf: IsoDate) {
  const deliverOn = order.deliveryWindow.date
  return {
    status: deliveryStatus(order.kind, deliverOn, sentOn, asOf),
    shippedOn: sentOn ? deliveryDates(order.kind, deliverOn, sentOn).shippedOn : null,
    outOn: deliverOn,
  }
}

function toConsoleOrder(
  entry: InboxEntry,
  order: Order,
  trip: Trip | null,
  asOf: IsoDate,
): ConsoleOrder {
  // Through the views, so a care partner changed in MyPD shows here too.
  const patient = findPatient(entry.patientId)
  const bagsPerNight = patient?.prescription.bagsPerNight ?? 0
  const tracking = delivery(order, entry.sentOn, asOf)
  return {
    orderId: order.id,
    kind: order.kind,
    patientName: patient?.name ?? 'Unknown patient',
    carePartner: patient?.carePartner ?? null,
    trip,
    order: { ...order, status: tracking.status },
    nights: trip ? daysBetween(trip.departOn, trip.returnOn) : DELIVERY_DAYS,
    lines: order.lines.map((line) => ({
      ...line,
      quantity: entry.sentQuantities?.[line.sku] ?? line.quantity,
      perNight: line.sku === SUPPLY_ITEMS.bags.sku ? bagsPerNight : 1,
    })),
    receivedOn: entry.receivedOn,
    needsApproval: order.kind === 'travel',
    approval:
      entry.approvedBy && entry.approvedOn
        ? { by: staffName(entry.approvedBy), on: entry.approvedOn }
        : null,
    sentOn: entry.sentOn ?? null,
    delivery: tracking,
    homeDelivery: trip ? homeDeliveryFor(entry.patientId, trip, asOf) : null,
  }
}

/** Reads the order (and the trip, for travel) from MyPD's API. Null if either is gone. */
async function load(entry: InboxEntry, base: string, asOf: IsoDate) {
  const [orderRes, tripRes] = await Promise.all([
    fetch(new URL(`/api/orders/${entry.orderId}`, base)),
    entry.tripId ? fetch(new URL(`/api/trips/${entry.tripId}`, base)) : null,
  ])
  if (!orderRes.ok || (tripRes && !tripRes.ok)) return null
  const order = OrderSchema.safeParse(await orderRes.json())
  if (!order.success) return null
  if (!tripRes) return toConsoleOrder(entry, order.data, null, asOf)
  const trip = TripSchema.safeParse(await tripRes.json())
  return trip.success ? toConsoleOrder(entry, order.data, trip.data, asOf) : null
}

function fromBooked({ order, sentOn }: BookedReorder, asOf: IsoDate): ConsoleOrder {
  const entry: InboxEntry = {
    orderId: order.id,
    kind: order.kind,
    patientId: order.patientId,
    receivedOn: order.placedOn,
    sentOn,
    deliverOn: order.deliveryWindow.date,
  }
  return toConsoleOrder(entry, order, null, asOf)
}

/** A demo order for ?state=sample, so the screen can be reviewed without the full demo path. */
function sampleOrder(asOf: IsoDate): ConsoleOrder {
  const idea = mariaTripIdea
  const nights = daysBetween(idea.departOn, idea.returnOn)
  const bags = findPatient(idea.patientId)?.prescription.bagsPerNight ?? 3
  const n = nights + 2
  const order: Order = {
    id: 'order-sample',
    patientId: idea.patientId,
    kind: 'travel',
    lines: [
      { ...SUPPLY_ITEMS.bags, quantity: n * bags },
      { ...SUPPLY_ITEMS.cassettes, quantity: n },
      { ...SUPPLY_ITEMS.drainBags, quantity: n },
    ],
    placedOn: asOf,
    deliveryWindow: { date: idea.departOn, slot: 'morning' },
    deliverTo: idea.destination,
    status: 'placed',
    tripId: 'trip-sample',
  }
  const trip: Trip = {
    id: 'trip-sample',
    patientId: idea.patientId,
    label: idea.label,
    destination: idea.destination,
    departOn: idea.departOn,
    returnOn: idea.returnOn,
    status: 'approved',
    orderId: order.id,
    airlineLetterReady: true,
  }
  const entry: InboxEntry = {
    orderId: order.id,
    kind: 'travel',
    tripId: trip.id,
    patientId: idea.patientId,
    receivedOn: asOf,
    approvedBy: NURSE_ID,
    approvedOn: asOf,
  }
  const sentOn = useTravelClub.getState().sampleSentOn
  const sent = sentOn ? { ...entry, sentOn, deliverOn: order.deliveryWindow.date } : entry
  return toConsoleOrder(sent, order, trip, asOf)
}

const SendBody = z.object({
  quantities: z.record(z.string(), z.number().int().min(0).max(500)),
  date: z.iso.date(),
})

export const handlers = [
  http.get(ORDERS_URL, async ({ request }) => {
    const url = new URL(request.url)
    const state = url.searchParams.get('state')
    const asOf = url.searchParams.get('date') ?? DEMO_START_DATE
    if (state === 'loading') await delay('infinite')
    await delay(300)
    if (state === 'error') return new HttpResponse(null, { status: 500 })
    if (state === 'empty') return HttpResponse.json([])
    if (state === 'sample') return HttpResponse.json([sampleOrder(asOf)])

    const loaded = await Promise.all(
      useTravelClub.getState().inbox.map((e) => load(e, request.url, asOf)),
    )
    const orders = [
      ...loaded.filter((o): o is ConsoleOrder => o !== null),
      // Booked reorders show once they were placed, so stepping back never shows the future.
      ...activeBooked(reorderedPatients())
        .filter((b) => b.order.placedOn <= asOf)
        .map((b) => fromBooked(b, asOf)),
    ].sort((a, b) => a.order.deliveryWindow.date.localeCompare(b.order.deliveryWindow.date))
    return HttpResponse.json(orders)
  }),

  http.post(`${ORDERS_URL}/:orderId/send`, async ({ params, request }) => {
    await delay(500)
    const parsed = SendBody.safeParse(await request.json())
    if (!parsed.success) return new HttpResponse(null, { status: 400 })
    const { date, quantities } = parsed.data
    const orderId = String(params.orderId)
    if (orderId === 'order-sample') {
      markSampleSent(date)
      return HttpResponse.json(sampleOrder(date))
    }
    // Booked reorders went out before the demo started.
    const booked = findBooked(orderId)
    if (booked) return HttpResponse.json(fromBooked(booked, date))

    const entry = findEntry(orderId)
    if (!entry) return new HttpResponse(null, { status: 404 })
    // The nurse decides: no travel order goes out before the trip is approved.
    if (entry.kind === 'travel' && !entry.approvedBy) return new HttpResponse(null, { status: 409 })
    const current = await load(entry, request.url, date)
    if (!current) return new HttpResponse(null, { status: 404 })
    const sent = entry.sentOn
      ? entry
      : markSent(orderId, date, current.order.deliveryWindow.date, quantities)
    const result = sent ? await load(sent, request.url, date) : null
    return result ? HttpResponse.json(result) : new HttpResponse(null, { status: 404 })
  }),
]
