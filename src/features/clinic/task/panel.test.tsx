import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { http, HttpResponse } from 'msw'
import { setupServer } from 'msw/node'
import type { ReactNode } from 'react'
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { emit } from '@/engine/events'
import { useSimulation } from '@/engine/simulation'
import { handlers as dynamics } from '@/mocks/handlers/dynamics'
import { handlers as fabric } from '@/mocks/handlers/fabric'
import { loadRiskList } from '../risk-list/load'
import type { RiskListRow } from '../risk-list/rows'
import { NightsChart } from './NightsChart'
import { MissingPatientPanel, PatientPanel } from './PatientPanel'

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

function withQueries(ui: ReactNode) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(<QueryClientProvider client={client}>{ui}</QueryClientProvider>)
}

async function flaggedRow(name: RegExp): Promise<{ row: RiskListRow; today: string }> {
  useSimulation.getState().advanceOneNight()
  const { rows, today } = await loadRiskList()
  const row = rows.find((r) => name.test(r.patient.name))
  if (!row) throw new Error(`No flagged row for ${name}`)
  return { row, today }
}

describe('patient panel', () => {
  it('shows Maria’s contact, reasons, nights and the suggested next step', async () => {
    const { row, today } = await flaggedRow(/^Maria/)
    withQueries(<PatientPanel row={row} today={today} wide onClose={() => {}} onSaved={() => {}} />)
    expect(screen.getByRole('heading', { level: 2, name: row.patient.name })).toBeInTheDocument()
    expect(await screen.findByText('J. Burnham, daughter')).toBeInTheDocument()
    const reasons = screen
      .getByRole('heading', { name: 'Why they were flagged' })
      .closest('section')
    if (!reasons) throw new Error('no reasons section')
    expect(within(reasons).getAllByRole('listitem').length).toBeGreaterThan(0)
    expect(screen.getByText(/complete.*Data from Sharesource \(simulated\)/)).toBeInTheDocument()
    expect(screen.getByRole('table', { name: /hours treated/ })).toBeInTheDocument()
    const step = screen.getByRole('region', { name: 'Suggested next step' })
    expect(step).toHaveTextContent(row.task.suggestedNextStep.text)
  })

  it('says the details didn’t load, and keeps the next step', async () => {
    const { row, today } = await flaggedRow(/^Maria/)
    server.use(http.get('/api/fabric/patients/:id', () => new HttpResponse(null, { status: 500 })))
    withQueries(<PatientPanel row={row} today={today} wide onClose={() => {}} onSaved={() => {}} />)
    expect(await screen.findByRole('alert')).toHaveTextContent('This patient’s details didn’t load')
    expect(screen.getByRole('region', { name: 'Suggested next step' })).toBeInTheDocument()
  })

  it('wraps a very long name instead of cutting it off', async () => {
    const { row, today } = await flaggedRow(/^Maria/)
    const long = 'Maximiliana Alexandrovna Featherstonehaugh-Worthington G.'
    withQueries(
      <PatientPanel
        row={{ ...row, patient: { ...row.patient, name: long } }}
        today={today}
        wide
        onClose={() => {}}
        onSaved={() => {}}
      />,
    )
    expect(screen.getByRole('heading', { level: 2, name: long })).toHaveClass('break-words')
  })

  it('says when the patient in the link isn’t on today’s list', () => {
    const onClose = vi.fn()
    withQueries(<MissingPatientPanel wide onClose={onClose} />)
    expect(screen.getByRole('heading', { name: 'Not on today’s calls' })).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Show the top patient' }))
    expect(onClose).toHaveBeenCalled()
  })

  it('says when there are no nights yet', () => {
    render(<NightsChart nights={[]} />)
    expect(screen.getByText('No treatment data yet')).toBeInTheDocument()
  })

  it('offers Log call and Mark as not at risk under the next step, and Cancel closes the form', async () => {
    const { row, today } = await flaggedRow(/^Maria/)
    withQueries(<PatientPanel row={row} today={today} wide onClose={() => {}} onSaved={() => {}} />)
    const step = screen.getByRole('region', { name: 'Suggested next step' })
    fireEvent.click(within(step).getByRole('button', { name: 'Log call' }))
    expect(screen.getByRole('region', { name: 'Log call' })).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }))
    expect(screen.queryByRole('region', { name: 'Log call' })).not.toBeInTheDocument()
    expect(within(step).getByRole('button', { name: 'Mark as not at risk' })).toBeInTheDocument()
  })

  it('has no actions once today’s call is logged', async () => {
    const { row, today } = await flaggedRow(/^Maria/)
    const done: RiskListRow = { ...row, call: { state: 'done', on: today } }
    withQueries(
      <PatientPanel row={done} today={today} wide onClose={() => {}} onSaved={() => {}} />,
    )
    expect(screen.queryByRole('button', { name: 'Log call' })).not.toBeInTheDocument()
    expect(screen.getByText('Done, called today')).toBeInTheDocument()
  })

  it('logs a call, which closes Maria’s task', async () => {
    const { row, today } = await flaggedRow(/^Maria/)
    withQueries(<PatientPanel row={row} today={today} wide onClose={() => {}} onSaved={() => {}} />)
    fireEvent.click(screen.getByRole('button', { name: 'Log call' }))
    const form = screen.getByRole('region', { name: 'Log call' })
    fireEvent.click(within(form).getByRole('button', { name: /Save and close task/ }))
    // Missing answers are named next to their questions, and nothing is saved.
    expect(within(form).getByText('Choose who you reached, or “No one”.')).toBeInTheDocument()
    fireEvent.click(within(form).getByLabelText('The patient'))
    fireEvent.click(within(form).getByLabelText('Back on track'))
    fireEvent.click(within(form).getByLabelText('Yes'))
    fireEvent.click(within(form).getByRole('button', { name: /Save and close task/ }))
    await waitFor(async () => {
      const { rows } = await loadRiskList()
      expect(rows.find((r) => r.patient.id === row.patient.id)?.call.state).toBe('done')
    })
  })

  it('dismisses Robert as not at risk with a reason, which takes him off the list', async () => {
    const { row, today } = await flaggedRow(/^Robert/)
    withQueries(<PatientPanel row={row} today={today} wide onClose={() => {}} onSaved={() => {}} />)
    const step = screen.getByRole('region', { name: 'Suggested next step' })
    fireEvent.click(within(step).getByRole('button', { name: 'Mark as not at risk' }))
    const form = screen.getByRole('region', { name: 'Mark as not at risk' })
    const save = within(form).getByRole('button', { name: 'Mark as not at risk' })
    fireEvent.click(save)
    const field = within(form).getByLabelText('Why isn’t this patient at risk?')
    expect(field).toHaveAttribute('aria-invalid', 'true')
    expect(field).toHaveAccessibleDescription(/Add a short reason/)
    fireEvent.change(field, { target: { value: 'On holiday, treating as planned' } })
    fireEvent.click(save)
    await waitFor(async () => {
      const { rows } = await loadRiskList()
      expect(rows.some((r) => r.patient.id === row.patient.id)).toBe(false)
    })
  })
})
