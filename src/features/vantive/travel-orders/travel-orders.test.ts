import { http, HttpResponse } from 'msw'
import { setupServer } from 'msw/node'
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import type { Order, Trip } from '@/contracts/domain'
import { emit } from '@/engine/events'
import { homeAddresses, NURSE_ID, SUPPLY_ITEMS } from '@/mocks/seed'
import { TravelOrdersSchema, TravelOrderSchema } from './api'
import { handlers } from './handlers'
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
const myPD = [
  http.get('*/api/trips/:id', () => HttpResponse.json(trip)),
  http.get('*/api/orders/:id', () => HttpResponse.json(order)),
]

const server = setupServer(...handlers, ...myPD)
const BASE = window.location.origin
const list = async () =>
  TravelOrdersSchema.parse(
    await (await fetch(`${BASE}/api/travel-club/orders?date=2026-03-02`)).json(),
  )
const send = (quantities: Record<string, number>) =>
  fetch(`${BASE}/api/travel-club/orders/order-1/send`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ quantities, date: '2026-03-03' }),
  })

beforeAll(() => server.listen())
afterAll(() => server.close())
beforeEach(() => emit('demo.reset', {}))

describe('Global Travel Club (simulated)', () => {
  it('starts empty', async () => {
    expect(await list()).toEqual([])
  })

  it('receives a trip request as a travel order waiting for the nurse', async () => {
    emit('trip.requested', { tripId: 'trip-1', patientId: 'p-maria', orderId: 'order-1' })
    const [o] = await list()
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
    const sent = TravelOrderSchema.parse(await res.json())
    expect(sent.approval?.by).toBe('J. Alvarez')
    expect(sent.sentOn).toBe('2026-03-03')
    expect(sent.lines[0]?.quantity).toBe(10)
  })

  it('clears on demo reset', () => {
    emit('trip.requested', { tripId: 'trip-1', patientId: 'p-maria', orderId: 'order-1' })
    emit('demo.reset', {})
    expect(useTravelClub.getState().inbox).toEqual([])
  })

  it('shows a sample order for review', async () => {
    const res = await fetch(`${BASE}/api/travel-club/orders?state=sample&date=2026-03-02`)
    const [o] = TravelOrdersSchema.parse(await res.json())
    expect(o?.approval).not.toBeNull()
  })
})
