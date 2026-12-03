import { render, screen } from '@testing-library/react'
import { RiskCards } from './RiskCards'
import { ReasonsList } from './row-parts'
import { nightsSummary, type RiskListRow } from './rows'
import { SAMPLE_TODAY } from './sample-rows'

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
  nights: [],
}

describe('risk list odd cases', () => {
  it('says so when there is no night data', () => {
    expect(nightsSummary([])).toBe('No nights recorded yet')
    expect(nightsSummary([null, null, null])).toBe('No data received for these nights yet')
  })

  it('says how many nights a new patient has had', () => {
    expect(nightsSummary(['complete', 'complete', 'short'])).toBe(
      '2 complete, 1 ended early (only 3 nights so far)',
    )
  })

  it('shows at most 3 reasons', () => {
    const reasons = (['short-treatments', 'uf-down', 'drain-alarms', 'alarms-up'] as const).map(
      (code, i) => ({ code, label: `Reason ${i + 1}` }),
    )
    render(<ReasonsList row={{ ...oddRow, score: { ...oddRow.score, reasons } }} />)
    expect(screen.getAllByRole('listitem')).toHaveLength(3)
    expect(screen.queryByText('Reason 4')).not.toBeInTheDocument()
  })

  it('shows a message instead of a blank space when there are no reasons', () => {
    render(<ReasonsList row={oddRow} />)
    expect(screen.getByText('No reasons recorded')).toBeInTheDocument()
  })

  it('renders a card for a very long name with no data', () => {
    render(<RiskCards shown={[{ row: oddRow, rank: 1 }]} today={SAMPLE_TODAY} emptyMessage="" />)
    expect(screen.getByRole('heading', { name: /Featherstonehaugh/ })).toBeInTheDocument()
    expect(screen.getByText('No nights recorded yet')).toBeInTheDocument()
  })
})
