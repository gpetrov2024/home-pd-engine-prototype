import { Link } from '@tanstack/react-router'
import { ArrowUpFromLine } from 'lucide-react'
import type { IsoDate } from '@/contracts/domain'
import { Button } from '@/ui/button'
import { callProgress, type RiskListRow } from './rows'
import { STAFF } from './staff'

/** Pieces of the "Today's calls" header (revised v3 hero screen). */

const DAY_LABEL = new Intl.DateTimeFormat('en-US', {
  weekday: 'short',
  month: 'short',
  day: 'numeric',
  timeZone: 'UTC',
})

/** "L. Li, clinic manager", or a plain fallback if the person isn't known. */
export function escalatedToLabel(row: RiskListRow): string {
  const staff = row.task.escalatedTo ? STAFF[row.task.escalatedTo] : undefined
  return staff ? `${staff.name}, ${staff.role}` : 'the clinic manager'
}

export function formatDay(day: IsoDate): string {
  return DAY_LABEL.format(new Date(day))
}

/** "1 of 7 calls done today", what is left, and how many of the weekly flags these are. */
export function CallCount({ rows, flagLimit }: { rows: RiskListRow[]; flagLimit: number }) {
  const { headline, detail } = callProgress(rows)
  return (
    <div className="md:text-right">
      <p className="font-medium">{headline}</p>
      {detail && <p className="text-meta text-muted-foreground">{detail}</p>}
      <p className="text-meta text-muted-foreground">
        {rows.length} of your {flagLimit} flags this week
      </p>
    </div>
  )
}

/** One line for each task that passed day 5 and went to the clinic manager (J1-B2-b). */
export function EscalationBanners({ rows }: { rows: RiskListRow[] }) {
  const escalated = rows.filter((row) => row.task.status === 'escalated')
  if (escalated.length === 0) return null
  return (
    <ul aria-label="Tasks sent to the clinic manager" className="mt-6 space-y-2">
      {escalated.map((row) => {
        const who = escalatedToLabel(row)
        const when = row.task.escalatedOn ? `, on ${formatDay(row.task.escalatedOn)}` : ''
        return (
          <li
            key={row.task.id}
            className="flex flex-wrap items-center gap-x-3 gap-y-1 rounded-lg border border-simulated-border bg-simulated py-2 pr-2 pl-4 text-sm text-simulated-foreground"
          >
            <div className="flex min-w-60 flex-1 items-start gap-3">
              <ArrowUpFromLine aria-hidden="true" strokeWidth={1.75} className="size-5 shrink-0" />
              <p className="min-w-0">
                {row.patient.name} is past day 5. The task went to {who}
                {when}.
              </p>
            </div>
            <Button variant="quiet" asChild>
              <Link
                from="/clinic/risk-list"
                to="/clinic/risk-list"
                search={(prev) => ({ ...prev, patient: row.patient.id })}
              >
                Open {row.patient.name}
              </Link>
            </Button>
          </li>
        )
      })}
    </ul>
  )
}
