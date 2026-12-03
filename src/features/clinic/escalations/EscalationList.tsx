import { Link } from '@tanstack/react-router'
import { CircleAlert } from 'lucide-react'
import { RiskBadge } from '@/ui/risk-badge'
import { Button } from '@/ui/button'
import { formatDay } from '../risk-list/header-parts'
import type { EscalationRow } from './load'
import { openText, overdueText } from './text'

/** The clinic manager's escalated tasks, open longest first (J1-B2-b). */
export function EscalationList({ rows }: { rows: EscalationRow[] }) {
  return (
    <ol aria-label="Tasks past day 5, open longest first" className="divide-y">
      {rows.map((row) => (
        <EscalationItem key={row.taskId} row={row} />
      ))}
    </ol>
  )
}

function EscalationItem({ row }: { row: EscalationRow }) {
  return (
    <li className="grid gap-x-6 gap-y-3 px-4 py-4 lg:grid-cols-[minmax(0,1fr)_12rem_13rem] lg:items-start">
      <div className="min-w-0">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <h2 className="text-card-title font-semibold break-words">{row.patient.name}</h2>
          <RiskBadge level={row.level} />
        </div>
        <p className="mt-1 text-sm">
          <span className="text-muted-foreground">Nurse: </span>
          {row.nurse ?? <span className="text-muted-foreground">Not on file</span>}
        </p>
        <p className="mt-1 text-sm text-muted-foreground">
          {row.topReason ?? 'No reasons recorded'}
        </p>
        <p className="mt-2 text-sm break-words">
          <span className="font-medium">Suggested next step: </span>
          {row.suggestedNextStep.text}
        </p>
      </div>

      <div className="flex flex-col gap-1 lg:items-end lg:text-right">
        <p className="text-sm font-medium tabular-nums">{openText(row.daysOpen)}</p>
        {row.daysPast > 0 && (
          <p className="flex items-center gap-1.5 text-sm font-medium text-risk-high tabular-nums">
            <CircleAlert aria-hidden="true" strokeWidth={1.75} className="size-4 shrink-0" />
            {overdueText(row.daysPast)}
          </p>
        )}
        {row.escalatedOn && (
          <p className="text-meta text-muted-foreground">
            Sent to you {formatDay(row.escalatedOn)}
          </p>
        )}
      </div>

      {/* A fixed column, so the status lines up from row to row. */}
      <Button
        variant="secondary"
        asChild
        className="max-w-full self-start text-center whitespace-normal lg:justify-self-end"
      >
        <Link to="/clinic/risk-list" search={{ patient: row.patient.id }}>
          Open {row.patient.name}
        </Link>
      </Button>
    </li>
  )
}
