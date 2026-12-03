import { ChevronRight } from 'lucide-react'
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
    <ul aria-label="Why it was flagged" className="space-y-1.5">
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
        <p className="text-xs text-muted-foreground">Sent to the clinic manager</p>
      )}
    </div>
  )
}

/** The row's arrow on wide screens. TODO(#33): go to this patient's task. */
export function OpenTaskArrow({ row }: { row: RiskListRow }) {
  return (
    <button
      type="button"
      className="inline-flex size-11 items-center justify-center rounded-md text-muted-foreground hover:bg-accent focus-visible:outline-2 focus-visible:outline-ring"
    >
      <ChevronRight aria-hidden="true" className="size-5" />
      <span className="sr-only">Open {row.patient.name}'s task</span>
    </button>
  )
}
