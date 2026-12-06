import { screen, within } from '@testing-library/react'
import { RiskWorklist } from './RiskWorklist'
import { type RiskListRow } from './rows'
import { SAMPLE_ROWS, SAMPLE_TODAY } from './test-rows'
import { renderOnRiskList } from './test-router'

const oddRow: RiskListRow = {
  patient: {
    id: 'odd',
    name: 'Maximiliana Alexandrovna Featherstonehaugh-Worthington G.',
    pdStartDate: '2026-11-25',
    therapy: 'APD',
  },
  score: { score: 90, level: 'high', baselineFrom: '2026-11-25', reasons: [] },
  task: {
    id: 'task-odd',
    createdOn: '2026-12-01',
    status: 'open',
    suggestedNextStep: { kind: 'call', text: 'Call to check on the treatment routine' },
  },
  call: { state: 'not-started' },
}

const renderList = (rows: RiskListRow[], emptyMessage = '', selectedId?: string) =>
  renderOnRiskList(
    <RiskWorklist
      shown={rows.map((row, i) => ({ row, rank: i + 1 }))}
      today={SAMPLE_TODAY}
      emptyMessage={emptyMessage}
      selectedId={selectedId}
    />,
  )

const byName = (name: string) => {
  const row = SAMPLE_ROWS.find((r) => r.patient.name === name)
  if (!row) throw new Error(`No sample row for ${name}`)
  return row
}

describe('risk list odd cases', () => {
  it('renders a very long name with no reasons', async () => {
    await renderList([oddRow])
    expect(screen.getByRole('heading', { name: /Featherstonehaugh/ })).toBeInTheDocument()
    expect(screen.getByText('No reasons recorded')).toBeInTheDocument()
  })

  it('shows at most 3 reasons: one main line and 2 on the "Also:" line', async () => {
    const reasons = (['short-treatments', 'uf-down', 'drain-alarms', 'alarms-up'] as const).map(
      (code, i) => ({ code, label: `Reason ${i + 1}` }),
    )
    await renderList([{ ...oddRow, score: { ...oddRow.score, reasons } }])
    expect(screen.getByText('Reason 1')).toBeInTheDocument()
    expect(screen.getByText('Also: reason 2, reason 3')).toBeInTheDocument()
    expect(screen.queryByText(/reason 4/i)).not.toBeInTheDocument()
  })

  it('shows the message instead of a blank list when nothing matches', async () => {
    await renderList([], 'No flagged patients match “Overdue” today')
    expect(screen.getByText('No flagged patients match “Overdue” today')).toBeInTheDocument()
  })

  it('groups patients under a heading for each risk level, with a count', async () => {
    await renderList(SAMPLE_ROWS)
    expect(screen.getByRole('heading', { name: 'High risk, 3 patients' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Medium risk, 4 patients' })).toBeInTheDocument()
  })

  it('says where each call stands', async () => {
    await renderList([byName('Omar F.'), byName('Ana P.'), byName('Tom L.')])
    const omar = screen.getByRole('heading', { name: 'Omar F.' }).closest('li')
    const ana = screen.getByRole('heading', { name: 'Ana P.' }).closest('li')
    const tom = screen.getByRole('heading', { name: 'Tom L.' }).closest('li')
    if (!omar || !ana || !tom) throw new Error('rows not found')
    expect(within(omar).getByText('Not started')).toBeInTheDocument()
    expect(within(ana).getByText('Done')).toBeInTheDocument()
    expect(within(ana).getByText('Contacted today')).toBeInTheDocument()
    expect(within(tom).getByText('Overdue by 1 day')).toBeInTheDocument()
    expect(within(tom).getByText('With L. Li, clinic manager')).toBeInTheDocument()
  })

  it('links each name to that patient’s panel, and marks the open one', async () => {
    await renderList([byName('Maria G.'), byName('Omar F.')], '', 'maria-g')
    const maria = screen.getByRole('link', { name: 'Maria G.' })
    expect(maria).toHaveAttribute('href', '/clinic/risk-list?patient=maria-g')
    expect(maria).toHaveAttribute('aria-current', 'true')
    expect(screen.getByRole('link', { name: 'Omar F.' })).not.toHaveAttribute('aria-current')
  })
})
