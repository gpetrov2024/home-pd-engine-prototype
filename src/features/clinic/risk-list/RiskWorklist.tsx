import type { IsoDate, RiskLevel } from '@/contracts/domain'
import { RiskBadge } from '@/ui/risk-badge'
import { WorklistRow, type RankedRow } from './row-parts'

const LEVELS: RiskLevel[] = ['high', 'medium', 'ok']

/**
 * The ranked worklist, split under a heading for each risk level (revised v3
 * hero screen). The same list at every screen width: on a phone the 5-day
 * clock and call status move under the reason.
 */
export function RiskWorklist({
  shown,
  today,
  emptyMessage,
  selectedId,
  unread = {},
}: {
  shown: RankedRow[]
  today: IsoDate
  emptyMessage: string
  /** The patient whose panel is open, if any. */
  selectedId?: string
  /** Unread care messages by patient id, for the mark on each row. */
  unread?: Record<string, number>
}) {
  if (shown.length === 0) {
    return <p className="px-4 py-8 text-center text-sm text-muted-foreground">{emptyMessage}</p>
  }
  return (
    <div className="divide-y">
      {LEVELS.map((level) => {
        const group = shown.filter(({ row }) => row.score.level === level)
        if (group.length === 0) return null
        const headingId = `risk-group-${level}`
        return (
          <section key={level} aria-labelledby={headingId}>
            <h2 id={headingId} className="flex items-center gap-2 px-4 pt-4">
              <RiskBadge level={level} variant="plain" />
              <span className="text-sm text-muted-foreground tabular-nums">
                <span aria-hidden="true">{group.length}</span>
                <span className="sr-only">
                  , {group.length} {group.length === 1 ? 'patient' : 'patients'}
                </span>
              </span>
            </h2>
            <ol className="divide-y">
              {group.map(({ row, rank }) => (
                <WorklistRow
                  key={row.task.id}
                  row={row}
                  rank={rank}
                  today={today}
                  selected={row.patient.id === selectedId}
                  unread={unread[row.patient.id] ?? 0}
                />
              ))}
            </ol>
          </section>
        )
      })}
    </div>
  )
}
