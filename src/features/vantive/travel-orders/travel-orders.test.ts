import { http, HttpResponse } from 'msw'
import { setupServer } from 'msw/node'
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import type { EventMap } from '@/contracts/events'
import type { Order, Trip } from '@/contracts/domain'
import { emit, on } from '@/engine/events'
import { useSimulation } from '@/engine/simulation'
import { homeAddresses, NURSE_ID, SUPPLY_ITEMS } from '@/mocks/seed'
import { ConsoleOrderSchema, ConsoleOrdersSchema, ORDERS_URL, type ConsoleOrder } from './api'
import { bookedReorders } from './booked'
import { handlers } from './handlers'
import { deliveryStatus } from './pinpoint'
import { useTravelClub } from './store'

// Stand-ins for MyPD's trip and order lookups, so this test stays inside Davin's area.
const trip: Trip = {
  id: 'trip-1',
  patientId: 'p-maria',
  label: 'Visiting my sister',
  destination: homeAddresses['p-maria']!,
  departOn: '2026-07-10',
  returnOn: '2026-07-17',
  status: 'requested',
  orderId: 'order-1',
  airlineLetterReady: false,
}
const order: Order = {
  id: 'order-1',
  patientId: 'p-maria',
  kind: 'travel',
  lines: [{ ...SUPPLY_ITEMS.cassettes, quantity: 9 }],
  placedOn: '2026-03-02',
  deliveryWindow: { date: '2026-07-10', slot: 'morning' },
  deliverTo: trip.destination,
  status: 'placed',
  tripId: 'trip-1',
}
const reorder: Order = {
  id: 'order-2',
  patientId: 'p-maria',
  kind: 'reorder',
  lines: [{ ...SUPPLY_ITEMS.bags, quantity: 90 }],
  placedOn: '2026-03-02',
  deliveryWindow: { date: '2026-03-04', slot: 'afternoon' },
  deliverTo: trip.destination,
  status: 'placed',
}
const myPD = [
  http.get('*/api/trips/:id', () => HttpResponse.json(trip)),
  http.get('*/api/orders/:id', ({ params }) =>
    HttpResponse.json(params.id === reorder.id ? reorder : order),
  ),
]

const server = setupServer(...handlers, ...myPD)
const BASE = window.location.origin
const list = async (date = '2026-03-02') =>
  ConsoleOrdersSchema.parse(await (await fetch(`${BASE}${ORDERS_URL}?date=${date}`)).json())
const incoming = async (date?: string) =>
  (await list(date)).filter((o) => !o.orderId.startsWith('order-booked-'))
const send = (quantities: Record<string, number>, orderId = 'order-1', date = '2026-03-03') =>
  fetch(`${BASE}${ORDERS_URL}/${orderId}/send`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ quantities, date }),
  })

beforeAll(() => server.listen())
afterAll(() => server.close())
beforeEach(() => emit('demo.reset', {}))

describe('Vantive orders (simulated)', () => {
  it('starts with the reorders booked before the demo, already on their way', async () => {
    const orders = await list()
    expect(orders).toHaveLength(bookedReorders.length)
    expect(orders.length).toBeGreaterThan(0)
    expect(orders.every((o) => o.kind === 'reorder' && o.sentOn !== null)).toBe(true)
    expect(orders.map((o) => o.delivery.status)).not.toContain('delivered')
  })

  it('receives a trip request as a travel order waiting for the nurse', async () => {
    emit('trip.requested', { tripId: 'trip-1', patientId: 'p-maria', orderId: 'order-1' })
    const [o] = await incoming()
    expect(o?.patientName).toBe('Maria G.')
    expect(o?.approval).toBeNull()
    expect(o?.nights).toBe(7)
  })

  it('refuses to send before the nurse approves', async () => {
    emit('trip.requested', { tripId: 'trip-1', patientId: 'p-maria', orderId: 'order-1' })
    expect((await send({ [SUPPLY_ITEMS.cassettes.sku]: 9 })).status).toBe(409)
  })

  it('sends once approved, with the quantities the specialist checked', async () => {
    emit('trip.requested', { tripId: 'trip-1', patientId: 'p-maria', orderId: 'order-1' })
    emit('trip.approved', { tripId: 'trip-1', patientId: 'p-maria', approvedBy: NURSE_ID })
    const res = await send({ [SUPPLY_ITEMS.cassettes.sku]: 10 })
    expect(res.status).toBe(200)
    const sent = ConsoleOrderSchema.parse(await res.json())
    expect(sent.approval?.by).toBe('J. Alvarez')
    expect(sent.sentOn).toBe('2026-03-03')
    expect(sent.lines[0]?.quantity).toBe(10)
  })

  it('clears on demo reset', () => {
    emit('trip.requested', { tripId: 'trip-1', patientId: 'p-maria', orderId: 'order-1' })
    emit('demo.reset', {})
    expect(useTravelClub.getState().inbox).toEqual([])
  })

  it('receives a reorder from MyPD and sends it without nurse approval', async () => {
    emit('reorder.confirmed', { orderId: 'order-2', patientId: 'p-maria' })
    const [o] = await incoming()
    expect(o).toMatchObject({ kind: 'reorder', needsApproval: false, sentOn: null, nights: 30 })
    expect(o?.delivery.status).toBe('placed')

    const updates: EventMap['delivery.updated'][] = []
    const off = on('delivery.updated', (e) => updates.push(e))
    const res = await send({ [SUPPLY_ITEMS.bags.sku]: 90 }, 'order-2', '2026-03-02')
    off()
    expect(res.status).toBe(200)
    expect(ConsoleOrderSchema.parse(await res.json()).delivery.status).toBe('confirmed')
    expect(updates).toEqual([{ orderId: 'order-2', patientId: 'p-maria', status: 'confirmed' }])
  })

  it('a reorder placed in MyPD replaces that patient’s booked delivery', async () => {
    const before = (await list()).filter((o) => o.patientName === 'Maria G.')
    expect(before).toHaveLength(1)
    emit('reorder.confirmed', { orderId: 'order-2', patientId: 'p-maria' })
    const after = (await list()).filter((o) => o.patientName === 'Maria G.')
    expect(after.map((o) => o.orderId)).toEqual(['order-2'])
  })

  it('moves a sent reorder along with the clock and says so each night', async () => {
    emit('reorder.confirmed', { orderId: 'order-2', patientId: 'p-maria' })
    await send({ [SUPPLY_ITEMS.bags.sku]: 90 }, 'order-2', '2026-03-02')
    const statusOn = async (date: string) =>
      (await incoming(date)).find((o: ConsoleOrder) => o.orderId === 'order-2')?.delivery.status
    expect(await statusOn('2026-03-03')).toBe('shipped')
    expect(await statusOn('2026-03-04')).toBe('out-for-delivery')
    expect(await statusOn('2026-03-05')).toBe('delivered')

    const updates: EventMap['delivery.updated'][] = []
    const off = on('delivery.updated', (e) => updates.push(e))
    useSimulation.getState().advanceOneNight() // to Mar 3
    off()
    expect(updates).toContainEqual({ orderId: 'order-2', patientId: 'p-maria', status: 'shipped' })
  })

  it('works out delivery status from the clock', () => {
    const s = (today: string, sentOn?: string) =>
      deliveryStatus('travel', '2026-03-10', sentOn, today)
    expect(s('2026-03-05')).toBe('placed')
    expect(s('2026-03-05', '2026-03-05')).toBe('confirmed')
    expect(s('2026-03-08', '2026-03-05')).toBe('shipped')
    expect(s('2026-03-10', '2026-03-05')).toBe('out-for-delivery')
    expect(s('2026-03-11', '2026-03-05')).toBe('delivered')
    // Sent late, on the day it should already be shipping
    expect(s('2026-03-09', '2026-03-09')).toBe('shipped')
  })

  it('shows a sample order for review', async () => {
    const res = await fetch(`${BASE}${ORDERS_URL}?state=sample&date=2026-03-02`)
    const [o] = ConsoleOrdersSchema.parse(await res.json())
    expect(o?.approval).not.toBeNull()
  })
})
