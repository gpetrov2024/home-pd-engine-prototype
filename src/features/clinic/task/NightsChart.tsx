import type { Treatment } from '@/contracts/domain'
import { cn } from '@/lib/utils'

/**
 * The last 14 nights: hours treated against hours prescribed (revised v3).
 * Short and skipped nights are amber and carry their hours as a label, so the
 * difference never rests on color alone. Screen readers get a table instead.
 */

const SHOWN_NIGHTS = 14
const DATE_LABEL = new Intl.DateTimeFormat('en-US', {
  month: 'short',
  day: 'numeric',
  timeZone: 'UTC',
})
const formatDate = (date: string) => DATE_LABEL.format(new Date(date))
const hours = (minutes: number) => Math.round((minutes / 60) * 10) / 10

const STATUS_LABEL: Record<Treatment['status'], string> = {
  complete: 'Complete',
  short: 'Ended early',
  skipped: 'Skipped',
}

export function NightsChart({ nights }: { nights: Treatment[] }) {
  const shown = nights.slice(-SHOWN_NIGHTS)
  const first = shown[0]
  const last = shown.at(-1)
  if (!first || !last) {
    return <p className="text-sm text-muted-foreground">No treatment data yet</p>
  }
  const prescribed = hours(last.plannedMinutes)
  const top = Math.max(prescribed, ...shown.map((n) => hours(n.actualMinutes)))
  const counts = {
    complete: shown.filter((n) => n.status === 'complete').length,
    short: shown.filter((n) => n.status === 'short').length,
    skipped: shown.filter((n) => n.status === 'skipped').length,
  }
  const summary = [
    `${counts.complete} complete`,
    counts.short > 0 && `${counts.short} ended early`,
    counts.skipped > 0 && `${counts.skipped} skipped`,
  ]
    .filter(Boolean)
    .join(', ')
  const middle = shown[Math.floor(shown.length / 2)]

  return (
    <figure>
      <div aria-hidden="true">
        <div className="relative ml-6 h-28">
          {/* The prescribed hours, as a dashed line across the bars. */}
          <div
            className="absolute inset-x-0 border-t border-dashed border-muted-foreground"
            style={{ bottom: `${(prescribed / top) * 100}%` }}
          />
          <span
            className="absolute -left-6 text-meta text-muted-foreground"
            style={{ bottom: `calc(${(prescribed / top) * 100}% - 0.5rem)` }}
          >
            {prescribed} h
          </span>
          <div className="absolute inset-0 flex items-end gap-0.5">
            {shown.map((night) => {
              const value = hours(night.actualMinutes)
              const low = night.status !== 'complete'
              return (
                <div
                  key={night.id}
                  title={`${formatDate(night.date)}: ${value} h, ${STATUS_LABEL[night.status].toLowerCase()}`}
                  className="flex h-full min-w-0 flex-1 flex-col items-center justify-end"
                >
                  {low && (
                    <span className="mb-0.5 text-meta text-risk-medium tabular-nums">{value}</span>
                  )}
                  <div
                    className={cn(
                      'w-full max-w-5 rounded-t-sm',
                      low ? 'bg-risk-medium' : 'bg-risk-ok',
                    )}
                    style={{ height: `${(value / top) * 100}%` }}
                  />
                </div>
              )
            })}
          </div>
        </div>
        <div className="mt-1 ml-6 flex justify-between border-t pt-1 text-meta text-muted-foreground">
          <span>{formatDate(first.date)}</span>
          {middle && <span>{formatDate(middle.date)}</span>}
          <span>{formatDate(last.date)}</span>
        </div>
      </div>
      <table className="sr-only">
        <caption>Last {shown.length} nights, hours treated</caption>
        <thead>
          <tr>
            <th scope="col">Night</th>
            <th scope="col">Hours treated</th>
            <th scope="col">Status</th>
          </tr>
        </thead>
        <tbody>
          {shown.map((night) => (
            <tr key={night.id}>
              <th scope="row">{formatDate(night.date)}</th>
              <td>
                {hours(night.actualMinutes)} of {hours(night.plannedMinutes)} hours
              </td>
              <td>{STATUS_LABEL[night.status]}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <figcaption className="mt-2 text-meta text-muted-foreground">
        {summary}. Data from Sharesource (simulated).
      </figcaption>
    </figure>
  )
}
