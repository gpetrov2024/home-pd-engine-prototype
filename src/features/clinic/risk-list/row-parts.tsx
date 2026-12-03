import { ChevronRight } from 'lucide-react'
import { Button } from '@/ui/button'
import type { IsoDate } from '@/contracts/domain'
import { FiveDayClock } from '@/ui/five-day-clock'
import type { RiskListRow } from './rows'

/** Pieces shared by the table rows and the phone cards, so both say exactly the same thing. */

export interface RankedRow {
  row: RiskListRow
  /** Position in the full ranked list, kept the same under every filter. */
  rank: number
}

export function ReasonsList({ row }: { row: RiskListRow }) {
  const baselineReset =
    row.prescriptionChangedOn !== undefined && row.score.baselineFrom === row.prescriptionChangedOn
  if (row.score.reasons.length === 0 && !baselineReset) {
    return <p className="text-muted-foreground">No reasons recorded</p>
  }
  return (
    <ul aria-label="Why it was flagged" className="space-y-1">
      {row.score.reasons.slice(0, 3).map((reason) => (
        <li key={reason.code}>{reason.label}</li>
      ))}
      {baselineReset && (
        // J1-X-b: tells the nurse the baseline moved with the prescription.
        <li>Compared with the new baseline after that change</li>
      )}
    </ul>
  )
}

export function RowClock({ row, today }: { row: RiskListRow; today: IsoDate }) {
  return (
    <div className="flex flex-col gap-1">
      <FiveDayClock createdOn={row.task.createdOn} now={new Date(`${today}T12:00:00`)} />
      {row.task.status === 'escalated' && (
        <p className="text-meta text-muted-foreground">Sent to the clinic manager</p>
      )}
    </div>
  )
}

/** The row's arrow on wide screens. TODO(#33): make this a link to this patient's task. */
export function OpenTaskArrow({ row }: { row: RiskListRow }) {
  return (
    <Button size="icon" variant="quiet">
      <ChevronRight aria-hidden="true" strokeWidth={1.75} />
      <span className="sr-only">Open {row.patient.name}’s task</span>
    </Button>
  )
}
