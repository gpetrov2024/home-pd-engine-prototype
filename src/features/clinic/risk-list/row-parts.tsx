import { Link } from '@tanstack/react-router'
import { MessageCircle } from 'lucide-react'
import type { IsoDate } from '@/contracts/domain'
import { cn } from '@/lib/utils'
import { FiveDayClock } from '@/ui/five-day-clock'
import { escalatedToLabel, formatDay } from './header-parts'
import { patientContext, reasonLines, type RiskListRow } from './rows'

/** One patient in the worklist (revised v3 hero screen). */

/** The id of a patient's name link, so focus can go back to it when their panel closes. */
export const patientLinkId = (patientId: string) => `patient-link-${patientId}`

export interface RankedRow {
  row: RiskListRow
  /** Position in the full ranked list, kept the same under every filter. */
  rank: number
}

/** Where today's call stands, in words: "Not started", "Contacted today". */
export function callStatusText(row: RiskListRow): string {
  if (row.call.state === 'done') return 'Contacted today'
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
      {baselineReset && row.prescriptionChangedOn && (
        // J1-X-b: tells the nurse the baseline moved with the prescription.
        <p className="text-meta text-muted-foreground">
          Prescription changed {formatDay(row.prescriptionChangedOn)}. Measured against the new
          baseline since then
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

export function WorklistRow({
  row,
  rank,
  today,
  selected,
  unread = 0,
}: RankedRow & {
  today: IsoDate
  selected: boolean
  /** Unread care messages from this patient or their care partner. */
  unread?: number
}) {
  const done = row.call.state === 'done'
  return (
    <li
      className={cn(
        // The name's link covers the whole row, so the row is one big target.
        'relative grid grid-cols-[2rem_minmax(0,1fr)] gap-x-3 gap-y-3 px-4 py-4 hover:bg-accent/50 sm:grid-cols-[2rem_minmax(0,1fr)_auto] sm:gap-x-4',
        selected && 'bg-accent/50 outline-2 -outline-offset-2 outline-primary',
      )}
    >
      <span
        className={cn('text-section font-medium tabular-nums', done && 'text-muted-foreground')}
      >
        {rank}
      </span>
      <div className="min-w-0">
        <div className="flex flex-wrap items-baseline gap-x-2">
          <h3
            className={cn(
              'text-card-title font-semibold break-words',
              done && 'text-muted-foreground',
            )}
          >
            <Link
              from="/clinic/risk-list"
              to="/clinic/risk-list"
              search={(prev) => ({ ...prev, patient: row.patient.id })}
              id={patientLinkId(row.patient.id)}
              aria-current={selected ? 'true' : undefined}
              className="rounded-sm after:absolute after:inset-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
            >
              {row.patient.name}
            </Link>
          </h3>
          <span className="text-meta whitespace-nowrap text-muted-foreground">
            {patientContext(row, today)}
          </span>
        </div>
        <ReasonLines row={row} done={done} />
        {unread > 0 && (
          <p className="mt-1 flex items-center gap-1.5 text-sm font-medium">
            <MessageCircle aria-hidden="true" strokeWidth={1.75} className="size-4 shrink-0" />
            {unread === 1 ? '1 new message' : `${unread} new messages`}
          </p>
        )}
      </div>
      <div className="col-start-2 sm:col-start-3">
        <RowStatus row={row} today={today} />
      </div>
    </li>
  )
}
