import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import {
  createMemoryHistory,
  createRootRoute,
  createRoute,
  createRouter,
  RouterProvider,
} from '@tanstack/react-router'
import { render, screen, within } from '@testing-library/react'
import { setupServer } from 'msw/node'
import type { ReactNode } from 'react'
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { emit } from '@/engine/events'
import { useSimulation } from '@/engine/simulation'
import { handlers as dynamics } from '@/mocks/handlers/dynamics'
import { handlers as fabric } from '@/mocks/handlers/fabric'
import type { NewPatientRow } from './load'
import { NewPatientItem } from './NewPatientRow'
import { NewPatients } from './NewPatients'
import { parseNewPatientsSearch } from './search'

const server = setupServer(...fabric, ...dynamics)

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

/** Renders `ui` on /clinic/new-patients, with Today's calls there for the links. */
async function renderAt(ui: ReactNode, url = '/clinic/new-patients') {
  const root = createRootRoute()
  const page = createRoute({
    getParentRoute: () => root,
    path: '/clinic/new-patients',
    validateSearch: parseNewPatientsSearch,
    component: () => ui,
  })
  const riskList = createRoute({
    getParentRoute: () => root,
    path: '/clinic/risk-list',
    component: () => null,
  })
  const router = createRouter({
    routeTree: root.addChildren([page, riskList]),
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

describe('new patients page', () => {
  it('shows a loading skeleton', async () => {
    await renderAt(<NewPatients />, '/clinic/new-patients?state=loading')
    expect(await screen.findByText('Loading…')).toBeInTheDocument()
  })

  it('says when patients will show up', async () => {
    await renderAt(<NewPatients />, '/clinic/new-patients?state=empty')
    expect(
      await screen.findByRole('heading', { name: 'No patients in their first 90 days' }),
    ).toBeInTheDocument()
  })

  it('says what happened and offers a retry when the service fails', async () => {
    await renderAt(<NewPatients />, '/clinic/new-patients?state=error')
    expect(
      await screen.findByRole('heading', { name: 'New patients didn’t load' }),
    ).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /Try again/ })).toBeInTheDocument()
  })

  it('says new patients are not scored before the first night', async () => {
    await renderAt(<NewPatients />)
    const omar = (await screen.findByRole('heading', { name: 'Omar F.' })).closest('li')
    if (!omar) throw new Error('No row for Omar F.')
    expect(within(omar).getByText(/Not scored yet/)).toBeInTheDocument()
    expect(within(omar).queryByText(/Flagged early/)).toBeNull()
  })

  it('shows Omar F.’s early flag in words, with his day, risk and reasons together', async () => {
    useSimulation.getState().advanceOneNight()
    await renderAt(<NewPatients />)
    const stage = await screen.findByRole('region', { name: /Days 15 to 30/ })
    const omar = within(stage).getByRole('heading', { name: 'Omar F.' }).closest('li')
    if (!omar) throw new Error('No row for Omar F.')
    expect(within(omar).getByText('Day 28 of 90')).toBeInTheDocument()
    expect(within(omar).getByText('Flagged early, first 90 days')).toBeInTheDocument()
    expect(within(omar).getByText('High risk')).toBeInTheDocument()
    expect(within(omar).getByRole('link', { name: 'Open Omar F.' })).toHaveAttribute(
      'href',
      '/clinic/risk-list?patient=p-omar',
    )
  })
})

describe('odd rows', () => {
  const base: NewPatientRow = {
    id: 'odd',
    name: 'Maximiliana Alexandrovna Featherstonehaugh-Worthington G.',
    day: 0,
    status: 'scored',
    level: 'ok',
    reasons: [],
    earlyFlag: false,
    onlyTighterThresholds: false,
  }
  const renderRow = (row: NewPatientRow) =>
    renderAt(
      <ul>
        <NewPatientItem row={row} />
      </ul>,
    )

  it('wraps a long name and says when nothing is flagged', async () => {
    await renderRow(base)
    expect(await screen.findByRole('heading', { name: base.name })).toHaveClass('break-words')
    expect(screen.getByText('Day 0 of 90')).toBeInTheDocument()
    expect(screen.getByText('Nothing flagged so far')).toBeInTheDocument()
    expect(screen.queryByRole('link')).toBeNull()
  })

  it('says when a flagged patient has no reasons', async () => {
    await renderRow({ ...base, level: 'high', earlyFlag: true })
    expect(await screen.findByText('No reasons recorded')).toBeInTheDocument()
    expect(screen.getByText('Flagged early, first 90 days')).toBeInTheDocument()
  })

  it('says when only the first-90-day checks raised the flag', async () => {
    await renderRow({ ...base, level: 'medium', earlyFlag: true, onlyTighterThresholds: true })
    expect(
      await screen.findByText('Flagged early by the first-90-day checks only'),
    ).toBeInTheDocument()
  })

  it('says why a patient who left or stopped sharing is no longer scored', async () => {
    await renderRow({ ...base, status: 'consent-withdrawn', level: null })
    expect(await screen.findByText('Stopped sharing data. No longer scored.')).toBeInTheDocument()
  })
})
