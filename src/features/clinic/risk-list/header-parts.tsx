import { ArrowUpFromLine } from 'lucide-react'
import type { IsoDate } from '@/contracts/domain'
import { useSession } from '@/app/session'
import { callProgress, type RiskListRow } from './rows'
import { NURSE_ID, STAFF } from './staff'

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
  const role = useSession((s) => s.role)
  // The list is one nurse's caseload. Anyone else reads it as theirs, not "yours".
  const whose = role === 'pd-nurse' ? 'your' : `${STAFF[NURSE_ID]?.name ?? 'the nurse'}’s`
  return (
    <div className="md:text-right">
      <p className="font-medium">{headline}</p>
      {detail && <p className="text-meta text-muted-foreground">{detail}</p>}
      <p className="text-meta text-muted-foreground">
        {rows.length} of {whose} {flagLimit} flags this week. The engine raises no more than{' '}
        {flagLimit} a week, so the list stays callable.
      </p>
    </div>
  )
}

/** Who decides, worded for the person reading. */
export function DecisionNote() {
  const role = useSession((s) => s.role)
  return (
    <p className="mt-6 text-meta text-muted-foreground">
      Risk comes from remote monitoring data (simulated). The engine suggests.{' '}
      {role === 'pd-nurse'
        ? 'You and the nephrologist decide.'
        : 'The nurse and the nephrologist decide.'}
    </p>
  )
}

/**
 * Tasks that passed day 5 and went to the clinic manager (J1-B2-b), as one line.
 * Each row also says "With L. Li", so a banner per task would only repeat it.
 * Neutral styling: the cream `simulated` colors mean "this is simulated", not "escalated".
 */
export function EscalationBanners({ rows }: { rows: RiskListRow[] }) {
  const escalated = rows.filter((row) => row.task.status === 'escalated')
  const first = escalated[0]
  if (!first) return null
  const who = escalatedToLabel(first)
  const names = escalated.map((row) => row.patient.name)
  const listed =
    names.length <= 3
      ? names.join(', ').replace(/, ([^,]*)$/, ' and $1')
      : `${names.slice(0, 2).join(', ')} and ${names.length - 2} more`
  return (
    <p
      role="note"
      className="mt-6 flex items-start gap-3 rounded-lg border bg-card px-4 py-3 text-sm text-foreground"
    >
      <ArrowUpFromLine aria-hidden="true" strokeWidth={1.75} className="mt-0.5 size-5 shrink-0" />
      <span className="min-w-0">
        {escalated.length === 1
          ? `${listed} is past day 5, so the task went to ${who}.`
          : `${escalated.length} tasks are past day 5 and went to ${who}: ${listed}.`}
      </span>
    </p>
  )
}
