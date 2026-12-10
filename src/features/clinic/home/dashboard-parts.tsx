import { Link, useNavigate } from '@tanstack/react-router'
import { ChevronRight } from 'lucide-react'
import type { IsoDate, Treatment } from '@/contracts/domain'
import { cn } from '@/lib/utils'
import { Combobox } from '@/ui/combobox'
import { patientTransitionName } from '@/ui/motion-utils'
import { RiskBadge } from '@/ui/risk-badge'
import { formatNightDate } from '../task/trend'
import {
  RISK_LABEL,
  clockState,
  patientContext,
  reasonLines,
  type RiskListRow,
} from '../risk-list/rows'

/**
 * Pieces of the clinic dashboard (owner: Theo, built with Grace). Every number
 * is a count of this demo's own simulated caseload, never a research figure.
 */

type ListSearch = { filter?: 'new' | 'overdue'; patient?: string }

/** One cell of the status strip: a label, a tabular count, and a line that says what it means. */
export interface StripCell {
  label: string
  value: string
  detail: string
  search: ListSearch
  /** Draws a done-of-total bar under the value. */
  progress?: { done: number; total: number }
  tone?: 'default' | 'high' | 'medium'
}

/**
 * The day at a glance, in one bar rather than separate cards, so it reads as one
 * instrument. Lighter in weight than the start card: the next call leads.
 */
export function StatusStrip({ cells }: { cells: StripCell[] }) {
  return (
    // Hairlines come from a 1px gap over the border color, so any number of cells divides
    // cleanly. An odd last cell spans the row on phones.
    <ul
      aria-label="Your day at a glance"
      className="grid grid-cols-2 gap-px overflow-hidden rounded-xl border bg-border lg:grid-flow-col lg:grid-cols-none lg:auto-cols-fr [&>li:last-child:nth-child(odd)]:col-span-2 lg:[&>li:last-child:nth-child(odd)]:col-span-1"
    >
      {cells.map((cell) => (
        <li key={cell.label} className="bg-card">
          <Link
            to="/clinic/risk-list"
            search={cell.search}
            className="group/cell flex h-full min-h-28 flex-col gap-1 px-5 py-4 outline-none transition-colors duration-160 ease-brand hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset"
          >
            <span className="flex items-center justify-between gap-2 text-sm text-muted-foreground">
              {cell.label}
              <ChevronRight
                aria-hidden="true"
                strokeWidth={1.75}
                className="size-4 shrink-0 opacity-0 transition-[opacity,transform] duration-160 ease-brand group-hover/cell:translate-x-0.5 group-hover/cell:opacity-100 group-focus-visible/cell:opacity-100"
              />
            </span>
            <data
              value={cell.value}
              className={cn(
                'text-title font-semibold',
                cell.tone === 'high' && 'text-risk-high',
                cell.tone === 'medium' && 'text-risk-medium',
              )}
            >
              {cell.value}
            </data>
            {cell.progress && <ProgressSegments {...cell.progress} />}
            <span className="text-meta text-muted-foreground">{cell.detail}</span>
          </Link>
        </li>
      ))}
    </ul>
  )
}

function ProgressSegments({ done, total }: { done: number; total: number }) {
  return (
    <span aria-hidden="true" className="flex gap-0.5">
      {Array.from({ length: total }, (_, i) => (
        <span
          key={i}
          className={cn(
            'h-1.5 flex-1 rounded-[1px] transition-colors duration-320 ease-brand',
            i < done ? 'bg-foreground' : 'bg-chart-range',
          )}
        />
      ))}
    </span>
  )
}

/**
 * A patient's last 7 nights as 7 squares, oldest on the left: full, ended early
 * (light with an outline) or skipped (empty, dashed). Their own data, so it
 * uses the chart series color, never a risk color. The text version is read
 * out instead of the squares.
 */
export function NightStrip({ nights }: { nights: Treatment[] }) {
  const last = nights.slice(-7)
  const count = (s: Treatment['status']) => last.filter((n) => n.status === s).length
  const label = `Last ${last.length} nights: ${count('complete')} full, ${count('short')} ended early, ${count('skipped')} skipped`
  return (
    <span className="flex items-center gap-0.5" role="img" aria-label={label}>
      {last.map((night) => (
        <span
          key={night.id}
          title={`${formatNightDate(night.date)}: ${night.status === 'complete' ? 'full' : night.status === 'short' ? 'ended early' : 'skipped'}`}
          className={cn(
            'size-3.5 rounded-[2px] border',
            night.status === 'complete' && 'border-chart-series bg-chart-series',
            night.status === 'short' && 'border-chart-series bg-chart-range',
            night.status === 'skipped' && 'border-dashed border-input bg-transparent',
          )}
        />
      ))}
    </span>
  )
}

export function NightStripSkeleton() {
  return (
    <span aria-hidden="true" className="flex gap-0.5">
      {Array.from({ length: 7 }, (_, i) => (
        <span key={i} className="size-3.5 rounded-[2px] bg-muted" />
      ))}
    </span>
  )
}

/** The key for the night squares, shown once above the queue. */
export function NightKey() {
  const item = (cls: string, text: string) => (
    <span className="inline-flex items-center gap-1.5">
      <span aria-hidden="true" className={cn('size-3 rounded-[2px] border', cls)} />
      {text}
    </span>
  )
  return (
    <p className="flex flex-wrap gap-x-4 gap-y-1 text-meta text-muted-foreground">
      {item('border-chart-series bg-chart-series', 'Full night')}
      {item('border-chart-series bg-chart-range', 'Ended early')}
      {item('border-dashed border-input', 'Skipped')}
    </p>
  )
}

/**
 * The queue after the start card, as a dense table from 768px and one card per
 * row below. Each name opens that patient on Today's calls, and its
 * view-transition-name carries the name into the panel heading there.
 */
export function QueueTable({
  rows,
  today,
  nights,
  search,
}: {
  rows: { row: RiskListRow; rank: number }[]
  today: IsoDate
  nights: (patientId: string) => Treatment[] | undefined
  search: ListSearch
}) {
  return (
    <div className="overflow-hidden rounded-xl border bg-card">
      <table className="w-full text-sm">
        <caption className="sr-only">The rest of today’s calls, in rank order</caption>
        <thead className="hidden border-b bg-muted text-left text-meta text-muted-foreground md:table-header-group">
          <tr>
            <th scope="col" className="w-16 py-2 pr-3 pl-4 font-normal">
              Rank
            </th>
            <th scope="col" className="py-2 pr-4 font-normal">
              Patient and top reason
            </th>
            <th scope="col" className="w-32 py-2 pr-4 font-normal">
              Last 7 nights
            </th>
            <th scope="col" className="w-28 py-2 pr-4 font-normal">
              5-day clock
            </th>
            <th scope="col" className="w-40 py-2 pr-4 font-normal">
              Risk
            </th>
          </tr>
        </thead>
        <tbody className="divide-y">
          {rows.map(({ row, rank }) => {
            const { day, overdueBy } = clockState(row, today)
            const n = nights(row.patient.id)
            const done = row.call.state === 'done'
            return (
              <tr
                key={row.patient.id}
                className="group/row relative grid grid-cols-[2rem_minmax(0,1fr)] gap-x-3 gap-y-2 px-4 py-3 transition-colors duration-160 ease-brand hover:bg-accent md:table-row md:p-0"
              >
                <td className="align-top text-muted-foreground md:py-3 md:pr-3 md:pl-4">{rank}</td>
                <td className="min-w-0 md:py-3 md:pr-4">
                  <Link
                    to="/clinic/risk-list"
                    search={{ ...search, patient: row.patient.id }}
                    viewTransition
                    className="font-medium outline-none after:absolute after:inset-0 focus-visible:after:ring-2 focus-visible:after:ring-ring focus-visible:after:ring-inset"
                  >
                    <span style={{ viewTransitionName: patientTransitionName(row.patient.id) }}>
                      {row.patient.name}
                    </span>
                  </Link>
                  <span className="ml-2 text-meta text-muted-foreground">
                    {patientContext(row, today)}
                  </span>
                  <span className={cn('block', done ? 'text-muted-foreground' : 'text-foreground')}>
                    {done ? 'Done, contacted today' : (reasonLines(row).main ?? 'No reason given')}
                  </span>
                </td>
                <td className="col-start-2 md:py-3 md:pr-4 md:align-middle">
                  {n ? <NightStrip nights={n} /> : <NightStripSkeleton />}
                </td>
                <td
                  className={cn(
                    'col-start-2 text-meta md:py-3 md:pr-4 md:align-middle md:text-sm',
                    overdueBy > 0 ? 'text-risk-high' : day >= 4 ? 'text-risk-medium' : '',
                  )}
                >
                  {overdueBy > 0
                    ? `Overdue by ${overdueBy} ${overdueBy === 1 ? 'day' : 'days'}`
                    : `Day ${day} of 5`}
                </td>
                <td className="col-start-2 md:py-3 md:pr-4 md:align-middle">
                  <span className="flex items-center justify-between gap-2">
                    <RiskBadge level={row.score.level} variant="plain" />
                    <ChevronRight
                      aria-hidden="true"
                      strokeWidth={1.75}
                      className="hidden size-4 shrink-0 text-muted-foreground transition-transform duration-160 ease-brand group-hover/row:translate-x-0.5 md:block"
                    />
                  </span>
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}

/**
 * Where open tasks sit on the 5-day clock, as one bar per day. Days 4 and 5
 * use the watch color and overdue the urgent one, as the clock itself does.
 */
export function ClockChart({ rows, today }: { rows: RiskListRow[]; today: IsoDate }) {
  const open = rows.filter((r) => r.call.state !== 'done')
  const buckets = [1, 2, 3, 4, 5].map((d) => ({
    label: `Day ${d}`,
    count: open.filter((r) => {
      const c = clockState(r, today)
      return c.overdueBy === 0 && c.day === d
    }).length,
    tone: d >= 4 ? 'medium' : 'default',
  }))
  buckets.push({
    label: 'Overdue',
    count: open.filter((r) => clockState(r, today).overdueBy > 0).length,
    tone: 'high',
  })
  const max = Math.max(1, ...buckets.map((b) => b.count))
  return (
    <section
      aria-labelledby="clock-title"
      className="flex flex-col gap-3 rounded-xl border bg-card p-5"
    >
      <div>
        <h2 id="clock-title" className="text-card-title font-semibold">
          On the 5-day clock
        </h2>
        <p className="text-meta text-muted-foreground">
          Open tasks by day. On day 5 a task goes to the clinic manager.
        </p>
      </div>
      <dl className="flex flex-col gap-1.5">
        {buckets.map((b) => (
          <div
            key={b.label}
            className="grid grid-cols-[4.5rem_minmax(0,1fr)_1.5rem] items-center gap-3 text-sm"
          >
            <dt className="text-muted-foreground">{b.label}</dt>
            <dd aria-hidden="true" className="h-3 rounded-[2px] bg-muted">
              <span
                className={cn(
                  'block h-full origin-left rounded-[2px] transition-transform duration-320 ease-brand',
                  b.tone === 'high'
                    ? 'bg-risk-high'
                    : b.tone === 'medium'
                      ? 'bg-risk-medium'
                      : 'bg-chart-series',
                )}
                style={{ transform: `scaleX(${b.count / max})` }}
              />
            </dd>
            <dd className="text-right font-medium tabular-nums">{b.count}</dd>
          </div>
        ))}
      </dl>
    </section>
  )
}

/** Find a patient on today's list by name. The full patient list (J1-B1-c) isn't built yet. */
export function PatientFinder({ rows, today }: { rows: RiskListRow[]; today: IsoDate }) {
  const navigate = useNavigate()
  return (
    <Combobox
      label="Find a patient on today’s list"
      placeholder="Find a patient"
      className="w-full sm:w-72"
      items={rows}
      getKey={(r) => r.patient.id}
      getText={(r) => r.patient.name}
      emptyText="No one on today’s list by that name. The full patient list is coming."
      onSelect={(r) =>
        void navigate({
          to: '/clinic/risk-list',
          search: { patient: r.patient.id },
          viewTransition: true,
        })
      }
      renderItem={(r) => (
        <span className="flex w-full min-w-0 items-center justify-between gap-3">
          <span className="min-w-0">
            <span className="block font-medium">{r.patient.name}</span>
            <span className="block text-meta text-muted-foreground">
              {patientContext(r, today)}
            </span>
          </span>
          <span className="shrink-0 text-meta text-muted-foreground">
            {r.call.state === 'done' ? 'Done' : RISK_LABEL[r.score.level]}
          </span>
        </span>
      )}
    />
  )
}
