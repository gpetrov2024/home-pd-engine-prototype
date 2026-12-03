import type { RequestHandler } from 'msw'
import { setupServer } from 'msw/node'
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { emit, on } from '@/engine/events'
import { approveTrip } from './api'
import { loadTrips } from './load'

// Every mock service, the same way the app loads them (src/mocks/browser.ts).
const files = import.meta.glob<{ handlers: RequestHandler[] }>(
  ['../../**/handlers.ts', '../../../mocks/handlers/*.ts'],
  { eager: true },
)
const server = setupServer(...Object.values(files).flatMap((f) => f.handlers ?? []))

beforeAll(() => {
  server.listen()
  // The mock API calls relative paths, which Node's fetch can't resolve on its own.
  const mockedFetch = globalThis.fetch
  vi.stubGlobal('fetch', (input: RequestInfo | URL, init?: RequestInit) =>
    mockedFetch(typeof input === 'string' ? new URL(input, window.location.origin) : input, init),
  )
})
afterEach(() => server.resetHandlers())
afterAll(() => {
  vi.unstubAllGlobals()
  server.close()
})
beforeEach(() => emit('demo.reset', {}))

/** Maria asks for her trip in MyPD, the way the MyPD screen does it. */
async function mariaRequestsTrip() {
  const res = await fetch('/api/mypd/trips', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      patientId: 'p-maria',
      label: 'Visiting my sister',
      destination: { line1: '12 Lake Road', city: 'Springfield', state: 'IL', postalCode: '62701' },
      departOn: '2026-07-10',
      returnOn: '2026-07-17',
      date: '2026-03-03',
    }),
  })
  const { trip, order } = (await res.json()) as { trip: { id: string }; order: { id: string } }
  emit('trip.requested', { tripId: trip.id, patientId: 'p-maria', orderId: order.id })
  return trip.id
}

describe('trip approvals', () => {
  it('has nothing to approve before a patient asks', async () => {
    expect(await loadTrips()).toMatchObject({ waiting: [], approved: [] })
  })

  it('picks up Maria’s trip request with its details', async () => {
    await mariaRequestsTrip()
    const { waiting, today } = await loadTrips()
    expect(waiting).toHaveLength(1)
    expect(waiting[0]).toMatchObject({
      patientName: 'Maria G.',
      trip: { label: 'Visiting my sister', departOn: '2026-07-10', returnOn: '2026-07-17' },
    })
    expect(today).toBeTruthy()
  })

  it('counts the same request once', async () => {
    const tripId = await mariaRequestsTrip()
    emit('trip.requested', { tripId, patientId: 'p-maria', orderId: 'order-1' })
    expect((await loadTrips()).waiting).toHaveLength(1)
  })

  it('approves the trip, moves it to approved and sends "trip approved"', async () => {
    const tripId = await mariaRequestsTrip()
    const heard = vi.fn()
    const off = on('trip.approved', heard)
    await approveTrip(tripId, 'staff-nurse', '2026-03-03')
    off()
    expect(heard).toHaveBeenCalledWith({ tripId, patientId: 'p-maria', approvedBy: 'staff-nurse' })
    const { waiting, approved } = await loadTrips()
    expect(waiting).toEqual([])
    expect(approved[0]?.approval).toMatchObject({
      approvedBy: 'staff-nurse',
      approvedOn: '2026-03-03',
    })
  })

  it('still lists a request whose trip details are missing', async () => {
    emit('trip.requested', { tripId: 'trip-404', patientId: 'p-maria', orderId: 'order-9' })
    const { waiting } = await loadTrips()
    expect(waiting[0]).toMatchObject({ patientName: 'Maria G.', trip: null })
  })

  it('clears on Reset demo', async () => {
    await mariaRequestsTrip()
    emit('demo.reset', {})
    expect((await loadTrips()).waiting).toEqual([])
  })
})
