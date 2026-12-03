import type { IsoDate } from '@/contracts/domain'
import { cn } from '@/lib/utils'
import { FiveDayClock } from '@/ui/five-day-clock'
import { escalatedToLabel } from './header-parts'
import { patientContext, reasonLines, type RiskListRow } from './rows'

/** One patient in the worklist (revised v3 hero screen). */

export interface RankedRow {
  row: RiskListRow
  /** Position in the full ranked list, kept the same under every filter. */
  rank: number
}

/** Where today's call stands, in words: "Not started", "Called today". */
export function callStatusText(row: RiskListRow): string {
  if (row.call.state === 'done') return 'Called today'
  if (row.task.status === 'escalated') return `With ${escalatedToLabel(row)}`
  return 'Not started'
}

export function ReasonLines({ row, done }: { row: RiskListRow; done: boolean }) {
  const { main, also, baselineReset } = reasonLines(row)
  return (
    <div className="mt-1">
      {main ? (
        <p className={cn('text-sm', done ? 'text-muted-foreground' : 'font-medium')}>{main}</p>
      ) : (
        <p className="text-sm text-muted-foreground">No reasons recorded</p>
      )}
      {also && <p className="text-meta text-muted-foreground">Also: {also}</p>}
      {baselineReset && (
        // J1-X-b: tells the nurse the baseline moved with the prescription.
        <p className="text-meta text-muted-foreground">
          Measured against the new baseline after that change
        </p>
      )}
    </div>
  )
}

/** The 5-day clock and the call status, or "Done" once the call is made. */
export function RowStatus({ row, today }: { row: RiskListRow; today: IsoDate }) {
  const done = row.call.state === 'done'
  return (
    <div className="flex flex-col gap-1 sm:items-end">
      {done ? (
        <p className="text-sm font-medium">Done</p>
      ) : (
        <FiveDayClock createdOn={row.task.createdOn} now={new Date(`${today}T12:00:00`)} />
      )}
      <p className="text-meta text-muted-foreground">{callStatusText(row)}</p>
    </div>
  )
}

export function WorklistRow({ row, rank, today }: RankedRow & { today: IsoDate }) {
  const done = row.call.state === 'done'
  return (
    <li className="grid grid-cols-[2rem_minmax(0,1fr)] gap-x-3 gap-y-3 px-4 py-4 sm:grid-cols-[2rem_minmax(0,1fr)_auto] sm:gap-x-4">
      <span
        className={cn('text-section font-medium tabular-nums', done && 'text-muted-foreground')}
      >
        {rank}
      </span>
      <div className="min-w-0">
        <div className="flex flex-wrap items-baseline gap-x-2">
          {/* TODO(#33): make the name a link that opens this patient's panel. */}
          <h3
            className={cn(
              'text-card-title font-semibold break-words',
              done && 'text-muted-foreground',
            )}
          >
            {row.patient.name}
          </h3>
          <span className="text-meta whitespace-nowrap text-muted-foreground">
            {patientContext(row, today)}
          </span>
        </div>
        <ReasonLines row={row} done={done} />
      </div>
      <div className="col-start-2 sm:col-start-3">
        <RowStatus row={row} today={today} />
      </div>
    </li>
  )
}
