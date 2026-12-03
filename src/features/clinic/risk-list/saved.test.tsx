import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { fireEvent, screen, waitFor, within } from '@testing-library/react'
import { setupServer } from 'msw/node'
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { emit } from '@/engine/events'
import { useSimulation } from '@/engine/simulation'
import { handlers as dynamics } from '@/mocks/handlers/dynamics'
import { handlers as fabric } from '@/mocks/handlers/fabric'
import { RiskList } from './RiskList'
import { renderOnRiskList } from './test-router'

const server = setupServer(...fabric, ...dynamics)

beforeAll(() => {
  server.listen()
  // The mock API calls relative paths, which Node's fetch can't resolve on its own.
  const mockedFetch = globalThis.fetch
  vi.stubGlobal('fetch', (input: RequestInfo | URL, init?: RequestInit) =>
    mockedFetch(typeof input === 'string' ? new URL(input, window.location.origin) : input, init),
  )
  // A wide screen, so the panel sits beside the list.
  vi.stubGlobal('matchMedia', (query: string) => ({
    matches: true,
    media: query,
    addEventListener: () => {},
    removeEventListener: () => {},
  }))
})
afterEach(() => server.resetHandlers())
afterAll(() => {
  vi.unstubAllGlobals()
  server.close()
})
beforeEach(() => {
  emit('demo.reset', {})
  useSimulation.getState().advanceOneNight()
})

function renderPage(url: string) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return renderOnRiskList(
    <QueryClientProvider client={client}>
      <RiskList />
    </QueryClientProvider>,
    url,
  )
}

describe('after a task is closed', () => {
  it('confirms the dismissal, moves focus to it and takes the patient off the list', async () => {
    await renderPage('/clinic/risk-list?patient=p-robert')
    const step = await screen.findByRole('region', { name: 'Suggested next step' })
    fireEvent.click(within(step).getByRole('button', { name: 'Mark as not at risk' }))
    const form = screen.getByRole('region', { name: 'Mark as not at risk' })
    fireEvent.change(within(form).getByLabelText('Why isn’t this patient at risk?'), {
      target: { value: 'On holiday, treating as planned' },
    })
    fireEvent.click(within(form).getByRole('button', { name: 'Mark as not at risk' }))

    const message = await screen.findByText(/^Robert K\. is marked as not at risk/)
    const status = message.closest('[role=status]')
    await waitFor(() => expect(document.activeElement).toBe(status))
    await waitFor(() => expect(screen.queryByRole('link', { name: /^Robert/ })).toBeNull())
  })
})
