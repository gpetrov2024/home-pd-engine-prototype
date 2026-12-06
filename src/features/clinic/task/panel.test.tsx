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
import { ExitSection } from './ExitSection'
import { MissingPatientPanel, PatientPanel } from './PatientPanel'
import { TrendCharts } from './TrendCharts'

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
    // The 4-week trend: both charts, each with a caption that names its comparison.
    expect(screen.getByRole('heading', { name: 'Treatment hours per night' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Fluid removed per night' })).toBeInTheDocument()
    expect(screen.getByText(/short or skipped, vs\./)).toBeInTheDocument()
    expect(screen.getByText('Data from Sharesource (simulated).')).toBeInTheDocument()
    // Screen readers hear one sentence per night instead of the drawing.
    const hours = screen.getByRole('list', { name: 'Treatment hours per night, each night' })
    expect(within(hours).getAllByRole('listitem')[0]).toHaveTextContent(/hours|skipped/)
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
    render(
      <TrendCharts
        nights={[]}
        prescription={{
          id: 'rx',
          patientId: 'p-test',
          effectiveFrom: '2026-02-01',
          plannedMinutes: 540,
          cyclesPerNight: 5,
          fillVolumeMl: 2000,
          targetUfMl: 900,
          bagsPerNight: 3,
        }}
        baselineFrom={null}
        asOf="2026-02-28"
        flagged={false}
      />,
    )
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
    expect(screen.getByText('Done, contacted today')).toBeInTheDocument()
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

  it('records that Robert left home PD, which takes him off the list', async () => {
    const { row, today } = await flaggedRow(/^Robert/)
    const onSaved = vi.fn()
    withQueries(<PatientPanel row={row} today={today} wide onClose={() => {}} onSaved={onSaved} />)
    fireEvent.click(await screen.findByRole('button', { name: 'Record that they left home PD' }))
    const form = screen.getByRole('region', { name: 'Record that they left home PD' })
    expect(form).toHaveTextContent(`This takes ${row.patient.name} off your lists`)
    const save = within(form).getByRole('button', { name: 'Record exit and stop scoring' })
    fireEvent.click(save)
    expect(within(form).getByText('Choose why they left home PD.')).toBeInTheDocument()
    fireEvent.click(within(form).getByLabelText('Moved to in-center hemodialysis'))
    expect(within(form).queryByText('Choose why they left home PD.')).not.toBeInTheDocument()
    fireEvent.click(save)
    await waitFor(() => expect(onSaved).toHaveBeenCalledWith('exited', row))
    const { rows } = await loadRiskList()
    expect(rows.some((r) => r.patient.id === row.patient.id)).toBe(false)
  })

  it('needs a note for “Other reason”', async () => {
    const { row, today } = await flaggedRow(/^Robert/)
    withQueries(<PatientPanel row={row} today={today} wide onClose={() => {}} onSaved={() => {}} />)
    fireEvent.click(await screen.findByRole('button', { name: 'Record that they left home PD' }))
    const form = screen.getByRole('region', { name: 'Record that they left home PD' })
    fireEvent.click(within(form).getByLabelText('Other reason'))
    fireEvent.click(within(form).getByRole('button', { name: 'Record exit and stop scoring' }))
    const note = within(form).getByLabelText(/^Note/)
    expect(note).toHaveAttribute('aria-invalid', 'true')
    expect(note).toHaveFocus()
  })

  it('says nothing changed when the exit doesn’t save', async () => {
    const { row, today } = await flaggedRow(/^Robert/)
    server.use(http.post('/api/fabric/exits', () => new HttpResponse(null, { status: 500 })))
    withQueries(<PatientPanel row={row} today={today} wide onClose={() => {}} onSaved={() => {}} />)
    fireEvent.click(await screen.findByRole('button', { name: 'Record that they left home PD' }))
    const form = screen.getByRole('region', { name: 'Record that they left home PD' })
    fireEvent.click(within(form).getByLabelText('Kidney transplant'))
    fireEvent.click(within(form).getByRole('button', { name: 'Record exit and stop scoring' }))
    expect(await within(form).findByRole('alert')).toHaveTextContent('nothing changed')
  })

  it('Cancel closes the exit form and goes back to its button', async () => {
    const { row, today } = await flaggedRow(/^Robert/)
    withQueries(<PatientPanel row={row} today={today} wide onClose={() => {}} onSaved={() => {}} />)
    fireEvent.click(await screen.findByRole('button', { name: 'Record that they left home PD' }))
    const form = screen.getByRole('region', { name: 'Record that they left home PD' })
    fireEvent.click(within(form).getByRole('button', { name: 'Cancel' }))
    const opener = screen.getByRole('button', { name: 'Record that they left home PD' })
    await waitFor(() => expect(opener).toHaveFocus())
  })
})

describe('exit already on file', () => {
  it('shows the coded reason instead of the form', () => {
    withQueries(
      <ExitSection
        patientId="p-1"
        name="Robert K."
        exit={{
          patientId: 'p-1',
          date: '2026-03-02',
          reason: 'transplant',
          recordedBy: 'n-1',
          note: 'Living donor',
        }}
        onSaved={() => {}}
      />,
    )
    const section = screen.getByRole('region', { name: 'Left home PD' })
    expect(section).toHaveTextContent('Kidney transplant')
    expect(section).toHaveTextContent('Living donor')
    expect(screen.queryByRole('button', { name: /left home PD/ })).not.toBeInTheDocument()
  })
})
