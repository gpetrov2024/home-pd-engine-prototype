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
import { EscalationList } from './EscalationList'
import { Escalations } from './Escalations'
import type { EscalationRow } from './load'
import { parseEscalationsSearch } from './search'

const server = setupServer(...fabric, ...dynamics)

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

/** Renders `ui` on /clinic/escalations, with Today's calls there for the links. */
async function renderAt(ui: ReactNode, url = '/clinic/escalations') {
  const root = createRootRoute()
  const page = createRoute({
    getParentRoute: () => root,
    path: '/clinic/escalations',
    validateSearch: parseEscalationsSearch,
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

describe('escalations page', () => {
  it('shows a loading skeleton', async () => {
    await renderAt(<Escalations />, '/clinic/escalations?state=loading')
    expect(await screen.findByText('Loading…')).toBeInTheDocument()
  })

  it('says what will show up when nothing is past day 5', async () => {
    await renderAt(<Escalations />, '/clinic/escalations?state=empty')
    expect(await screen.findByRole('heading', { name: 'No tasks past day 5' })).toBeInTheDocument()
  })

  it('says what happened and offers a retry when the service fails', async () => {
    await renderAt(<Escalations />, '/clinic/escalations?state=error')
    expect(
      await screen.findByRole('heading', { name: 'Escalations didn’t load' }),
    ).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /Try again/ })).toBeInTheDocument()
  })

  it('lists tasks past day 5 with the nurse, overdue in words and a link to the patient', async () => {
    useSimulation.getState().advanceDays(7)
    await renderAt(<Escalations />)
    const list = await screen.findByRole('list', { name: /open longest first/ })
    const tom = within(list).getByRole('heading', { name: 'Tom L.' }).closest('li')
    if (!tom) throw new Error('No row for Tom L.')
    expect(within(tom).getByText('J. Alvarez')).toBeInTheDocument()
    expect(within(tom).getByText('Open 6 days')).toBeInTheDocument()
    expect(within(tom).getByText('Overdue by 1 day')).toBeInTheDocument()
    expect(within(tom).getByRole('link', { name: 'Open Tom L.' })).toHaveAttribute(
      'href',
      '/clinic/risk-list?patient=p-tom',
    )
    expect(screen.getAllByText('7 tasks past day 5').length).toBeGreaterThan(0)
  })
})

describe('odd rows', () => {
  it('wraps a long name and fills in what is missing', async () => {
    const long = 'Maximiliana Alexandrovna Featherstonehaugh-Worthington G.'
    const row: EscalationRow = {
      taskId: 't',
      patient: { id: 'odd', name: long },
      level: 'high',
      topReason: null,
      nurse: null,
      createdOn: '2026-03-03',
      escalatedOn: null,
      daysOpen: 6,
      daysPast: 1,
      suggestedNextStep: { kind: 'call', text: 'Call to check on the treatment routine' },
    }
    await renderAt(<EscalationList rows={[row]} />)
    expect(await screen.findByRole('heading', { name: long })).toHaveClass('break-words')
    expect(screen.getByText('No reasons recorded')).toBeInTheDocument()
    expect(screen.getByText('Not on file')).toBeInTheDocument()
    expect(screen.queryByText(/Sent to you/)).toBeNull()
    expect(screen.getByRole('link', { name: `Open ${long}` })).toHaveClass('whitespace-normal')
  })
})
