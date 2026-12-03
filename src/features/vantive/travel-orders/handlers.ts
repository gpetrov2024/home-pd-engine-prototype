import { delay, http, HttpResponse } from 'msw'
import { z } from 'zod'
import type { Id, IsoDate, Order, Trip } from '@/contracts/domain'
import { OrderSchema, TripSchema } from '@/contracts/schemas'
import { addDaysIso, DEMO_START_DATE, daysBetween } from '@/engine/clock'
import {
  DELIVERY_DAYS,
  mariaTripIdea,
  NURSE_ID,
  patients,
  staff,
  SUPPLY_ITEMS,
  supplyForecast,
} from '@/mocks/seed'
import type { TravelOrder } from './api'
import { findEntry, markSampleSent, markSent, useTravelClub, type InboxEntry } from './store'

/**
 * GLOBAL TRAVEL CLUB (simulated, owner: Davin)
 *
 * GET  /api/travel-club/orders            incoming travel orders, newest trip first
 * POST /api/travel-club/orders/:id/send   the specialist sends one, once the nurse approved it
 *
 * The trip and its pre-filled order come from MyPD's API, so this file never
 * reads another area's internals.
 */

const staffName = (id: Id) => staff.find((s) => s.id === id)?.name ?? 'The care team'

/**
 * The patient's next home delivery that falls on or after the trip starts. If it
 * lands during the trip, it moves to the day after she gets home.
 */
function homeDeliveryFor(patientId: Id, trip: Trip, asOf: IsoDate): TravelOrder['homeDelivery'] {
  let next = supplyForecast(patientId, asOf)?.nextDeliveryOn
  if (!next) return null
  while (next < trip.departOn) next = addDaysIso(next, DELIVERY_DAYS)
  const clashes = next <= trip.returnOn
  return { on: next, movesTo: clashes ? addDaysIso(trip.returnOn, 1) : null }
}

function toTravelOrder(entry: InboxEntry, trip: Trip, order: Order, asOf: IsoDate): TravelOrder {
  const patient = patients.find((p) => p.id === entry.patientId)
  const bagsPerNight = patient?.prescription.bagsPerNight ?? 0
  return {
    orderId: order.id,
    patientName: patient?.name ?? 'Unknown patient',
    carePartner: patient?.carePartner ?? null,
    trip,
    order,
    nights: daysBetween(trip.departOn, trip.returnOn),
    lines: order.lines.map((line) => ({
      ...line,
      quantity: entry.sentQuantities?.[line.sku] ?? line.quantity,
      perNight: line.sku === SUPPLY_ITEMS.bags.sku ? bagsPerNight : 1,
    })),
    receivedOn: entry.receivedOn,
    approval:
      entry.approvedBy && entry.approvedOn
        ? { by: staffName(entry.approvedBy), on: entry.approvedOn }
        : null,
    sentOn: entry.sentOn ?? null,
    homeDelivery: homeDeliveryFor(entry.patientId, trip, asOf),
  }
}

/** Reads the trip and order from MyPD's API. Null if either is gone. */
async function load(entry: InboxEntry, base: string, asOf: IsoDate) {
  const [tripRes, orderRes] = await Promise.all([
    fetch(new URL(`/api/trips/${entry.tripId}`, base)),
    fetch(new URL(`/api/orders/${entry.orderId}`, base)),
  ])
  if (!tripRes.ok || !orderRes.ok) return null
  const trip = TripSchema.safeParse(await tripRes.json())
  const order = OrderSchema.safeParse(await orderRes.json())
  return trip.success && order.success ? toTravelOrder(entry, trip.data, order.data, asOf) : null
}

/** A demo order for ?state=sample, so the screen can be reviewed without the full demo path. */
function sampleOrder(asOf: IsoDate): TravelOrder {
  const idea = mariaTripIdea
  const nights = daysBetween(idea.departOn, idea.returnOn)
  const bags = patients.find((p) => p.id === idea.patientId)?.prescription.bagsPerNight ?? 3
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
    tripId: trip.id,
    patientId: idea.patientId,
    receivedOn: asOf,
    approvedBy: NURSE_ID,
    approvedOn: asOf,
  }
  const sentOn = useTravelClub.getState().sampleSentOn
  return toTravelOrder(sentOn ? { ...entry, sentOn } : entry, trip, order, asOf)
}

const SendBody = z.object({
  quantities: z.record(z.string(), z.number().int().min(0).max(500)),
  date: z.iso.date(),
})

export const handlers = [
  http.get('/api/travel-club/orders', async ({ request }) => {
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
    const orders = loaded
      .filter((o): o is TravelOrder => o !== null)
      .sort((a, b) => a.trip.departOn.localeCompare(b.trip.departOn))
    return HttpResponse.json(orders)
  }),

  http.post('/api/travel-club/orders/:orderId/send', async ({ params, request }) => {
    await delay(500)
    const parsed = SendBody.safeParse(await request.json())
    if (!parsed.success) return new HttpResponse(null, { status: 400 })
    if (params.orderId === 'order-sample') {
      markSampleSent(parsed.data.date)
      return HttpResponse.json(sampleOrder(parsed.data.date))
    }
    const entry = findEntry(String(params.orderId))
    if (!entry) return new HttpResponse(null, { status: 404 })
    // The nurse decides: nothing goes to the Travel Club before the trip is approved.
    if (!entry.approvedBy) return new HttpResponse(null, { status: 409 })
    if (!entry.sentOn) markSent(entry.orderId, parsed.data.date, parsed.data.quantities)
    const sent = await load(findEntry(entry.orderId) ?? entry, request.url, parsed.data.date)
    return sent ? HttpResponse.json(sent) : new HttpResponse(null, { status: 404 })
  }),
]
