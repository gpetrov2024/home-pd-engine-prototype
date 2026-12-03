import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import {
  createMemoryHistory,
  createRootRoute,
  createRoute,
  createRouter,
  RouterProvider,
} from '@tanstack/react-router'
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import type { RequestHandler } from 'msw'
import { setupServer } from 'msw/node'
import type { ReactNode } from 'react'
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import type { Trip } from '@/contracts/domain'
import { emit } from '@/engine/events'
import type { TripItem } from './load'
import { parseTripsSearch } from './search'
import { TripCard } from './TripCard'
import { Trips } from './Trips'

// Every mock service, the same way the app loads them (src/mocks/browser.ts).
const files = import.meta.glob<{ handlers: RequestHandler[] }>(
  ['../../**/handlers.ts', '../../../mocks/handlers/*.ts'],
  { eager: true },
)
const server = setupServer(...Object.values(files).flatMap((f) => f.handlers ?? []))

beforeAll(() => {
  server.listen()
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

async function renderAt(ui: ReactNode, url = '/clinic/trips') {
  const root = createRootRoute()
  const page = createRoute({
    getParentRoute: () => root,
    path: '/clinic/trips',
    validateSearch: parseTripsSearch,
    component: () => ui,
  })
  const router = createRouter({
    routeTree: root.addChildren([page]),
    history: createMemoryHistory({ initialEntries: [url] }),
  })
  await router.load()
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(
    <QueryClientProvider client={client}>
      <RouterProvider router={router} />
    </QueryClientProvider>,
  )
}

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
}

describe('trips page', () => {
  it('shows a loading skeleton', async () => {
    await renderAt(<Trips />, '/clinic/trips?state=loading')
    expect(await screen.findByText('Loading…')).toBeInTheDocument()
  })

  it('says when a trip will show up', async () => {
    await renderAt(<Trips />, '/clinic/trips?state=empty')
    expect(await screen.findByRole('heading', { name: 'No trips to approve' })).toBeInTheDocument()
  })

  it('says what happened and offers a retry when the service fails', async () => {
    await renderAt(<Trips />, '/clinic/trips?state=error')
    expect(await screen.findByRole('heading', { name: 'Trips didn’t load' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /Try again/ })).toBeInTheDocument()
  })

  it('approves Maria’s trip and airline letter, then confirms it', async () => {
    await mariaRequestsTrip()
    await renderAt(<Trips />)
    const waiting = await screen.findByRole('region', { name: /Waiting for you/ })
    expect(within(waiting).getByRole('heading', { name: 'Maria G.' })).toBeInTheDocument()
    expect(within(waiting).getByText('Fri, Jul 10 to Fri, Jul 17, 7 nights')).toBeInTheDocument()
    expect(
      within(waiting).getByRole('region', { name: 'Airline letter (simulated)' }),
    ).toBeInTheDocument()

    fireEvent.click(
      within(waiting).getByRole('button', { name: /Approve trip and airline letter/ }),
    )
    // Saving, then refreshing the list, takes about a second in the mock services.
    const message = await screen.findByText(
      'Trip and airline letter approved for Maria G.',
      {},
      { timeout: 4000 },
    )
    await waitFor(() => expect(document.activeElement).toBe(message.closest('[role=status]')))
    const approved = await screen.findByRole('region', { name: /Approved/ })
    expect(within(approved).getByRole('heading', { name: 'Maria G.' })).toBeInTheDocument()
    expect(within(approved).queryByRole('button', { name: /Approve/ })).toBeNull()
  })
})

describe('odd trip cards', () => {
  const trip: Trip = {
    id: 'trip-1',
    patientId: 'odd',
    label: 'A very long trip name that keeps going to see family across the whole country',
    destination: { line1: '1 Main St', city: 'Springfield', state: 'IL', postalCode: '62701' },
    departOn: '2026-07-10',
    returnOn: '2026-07-11',
    status: 'requested',
    orderId: 'order-1',
    airlineLetterReady: false,
  }
  const base: TripItem = {
    approval: { tripId: 'trip-1', patientId: 'odd', orderId: 'order-1' },
    patientName: 'Maximiliana Alexandrovna Featherstonehaugh-Worthington G.',
    trip,
  }
  const renderCard = (item: TripItem) =>
    renderAt(
      <ul>
        <TripCard item={item} today="2026-03-03" onApproved={() => {}} />
      </ul>,
    )

  it('wraps a long name and trip name, and counts one night', async () => {
    await renderCard(base)
    expect(await screen.findByRole('heading', { name: base.patientName ?? '' })).toHaveClass(
      'break-words',
    )
    expect(screen.getByText('Fri, Jul 10 to Sat, Jul 11, 1 night')).toBeInTheDocument()
  })

  it('can’t be approved without the trip details, and says why', async () => {
    await renderCard({ ...base, trip: null, patientName: null })
    expect(await screen.findByRole('heading', { name: 'Patient not on file' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /Approve trip/ })).toBeDisabled()
    expect(screen.getByText(/can’t be approved until its details load/)).toBeInTheDocument()
  })
})
