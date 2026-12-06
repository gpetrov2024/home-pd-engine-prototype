import { useQuery } from '@tanstack/react-query'
import { Link } from '@tanstack/react-router'
import { ChevronRight } from 'lucide-react'
import { useSession } from '@/app/session'
import type { IsoDate } from '@/contracts/domain'
import { RiskBadge } from '@/ui/risk-badge'
import { VantiveChevrons } from '@/ui/brand'
import { buttonVariants } from '@/ui/button'
import { EmptyState, ErrorState, LoadingState } from '@/ui/states'
import { cn } from '@/lib/utils'
import { type EscalationRow, type EscalationsData, loadEscalations } from '../escalations/load'
import { formatDay } from '../risk-list/header-parts'
import { loadRiskList, type RiskListData } from '../risk-list/load'
import {
  callProgress,
  clockState,
  isNewPatient,
  patientContext,
  rankRows,
  reasonLines,
  type RiskListRow,
} from '../risk-list/rows'
import { NURSE_ID, STAFF } from '../risk-list/staff'

/**
 * CLINIC HOME (owner: Theo). Answers "where do I start today?"
 *
 * Like the clinician view in the stroke-care case study the team reviewed, the
 * nurse lands on people, not charts: the top-ranked patient with one button to
 * start, the next few on the list, and a short summary of the day on the side.
 * The full queue stays on Today's calls. Transitional care nurses see only
 * their new starters (day 0 to 90). The clinic manager's home leads with the
 * tasks escalated to them at day 5 instead.
 *
 * 1024px and up: start card and next patients on the left, the day on the right.
 * Below: one column, the day summary under the start card.
 */
export function ClinicHome() {
  const role = useSession((s) => s.role)
  const newOnly = role === 'transitional-care'
  const isManager = role === 'clinic-manager'

  // Same key as Today's calls, so a call logged there shows here straight away.
  const list = useQuery({
    queryKey: ['clinic-risk-list', undefined],
    queryFn: () => loadRiskList(),
  })
  const escalations = useQuery({
    queryKey: ['clinic-home', 'escalations'],
    queryFn: () => loadEscalations(),
    enabled: isManager,
  })

  return (
    <div className="mx-auto flex w-full max-w-[86rem] flex-col gap-6 px-4 py-6 md:px-8 md:py-8">
      {list.isPending ? (
        <HomeSkeleton />
      ) : list.isError ? (
        <ErrorState title="Today’s list didn’t load" onRetry={() => void list.refetch()}>
          No patient data was changed. Try again, or open Today’s calls from the menu.
        </ErrorState>
      ) : isManager ? (
        <ManagerContent
          data={list.data}
          escalations={escalations.data ?? null}
          escalationsFailed={escalations.isError}
          onRetryEscalations={() => void escalations.refetch()}
        />
      ) : (
        <HomeContent data={list.data} newOnly={newOnly} />
      )}
    </div>
  )
}

function HomeContent({ data, newOnly }: { data: RiskListData; newOnly: boolean }) {
  const { today } = data
  const ranked = rankRows(data.rows, today).filter((row) => !newOnly || isNewPatient(row, today))
  const waiting = ranked.filter((row) => row.call.state !== 'done')
  const [first, ...next] = waiting
  const listSearch = newOnly ? { filter: 'new' as const } : {}

  return (
    <>
      <header className="flex flex-col gap-1">
        <h1 className="text-title font-semibold text-balance">
          {newOnly ? 'Your new starters today' : 'Where to start today'}
        </h1>
        <p className="text-sm text-muted-foreground">
          {formatDay(today)}. Updated 6:00 am from Sharesource (simulated)
        </p>
      </header>

      {data.scored === 0 ? (
        <EmptyState title="No risk scores yet">
          The engine scores each patient after a night of treatment data comes in from Sharesource
          (simulated). Anyone who needs a call will show up here the next morning.
        </EmptyState>
      ) : (
        <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(18rem,1fr)]">
          <div className="flex min-w-0 flex-col gap-6">
            {first ? (
              <StartCard row={first} today={today} />
            ) : (
              <EmptyState title="Every call on today’s list is done">
                New flags arrive each morning after the overnight treatment data comes in.
              </EmptyState>
            )}
            {next.length > 0 && (
              <NextUp
                rows={next.slice(0, 4).map((row) => ({ row, rank: ranked.indexOf(row) + 1 }))}
                today={today}
                total={waiting.length}
                search={listSearch}
              />
            )}
          </div>
          <YourDay rows={ranked} today={today} newOnly={newOnly} title="Your day" />
        </div>
      )}

      <p className="text-meta text-muted-foreground">
        Risk comes from remote monitoring data (simulated). The engine suggests. You and the
        nephrologist decide.
      </p>
    </>
  )
}

/** The top-ranked patient still waiting for a call, with the one primary action on the page. */
function StartCard({ row, today }: { row: RiskListRow; today: IsoDate }) {
  const reasons = reasonLines(row)
  const { day, overdueBy } = clockState(row, today)

  return (
    <section
      aria-labelledby="start-title"
      className="flex flex-col gap-5 rounded-xl border bg-card p-6"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex min-w-0 flex-col gap-1">
          <p className="text-sm text-muted-foreground">First on your list</p>
          <h2 id="start-title" className="text-section font-semibold break-words">
            {row.patient.name}
          </h2>
          <p className="text-sm text-muted-foreground">{patientContext(row, today)}</p>
        </div>
        <RiskBadge level={row.score.level} />
      </div>

      <dl className="grid gap-4 border-t pt-4 sm:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <div className="flex min-w-0 flex-col gap-1">
          <dt className="text-sm text-muted-foreground">Why they were flagged</dt>
          <dd className="text-base">
            {reasons.main ?? 'The engine gave no reason for this flag.'}
            {reasons.also && (
              <span className="block text-sm text-muted-foreground">Also: {reasons.also}</span>
            )}
          </dd>
        </div>
        <div className="flex min-w-0 flex-col gap-1">
          <dt className="text-sm text-muted-foreground">Suggested next step</dt>
          <dd className="text-base">{row.task.suggestedNextStep.text}</dd>
          <dd className={cn('text-sm', overdueBy > 0 ? 'text-risk-high' : 'text-muted-foreground')}>
            {overdueBy > 0
              ? `Overdue by ${overdueBy} ${overdueBy === 1 ? 'day' : 'days'}`
              : `Day ${day} of 5`}
          </dd>
        </div>
      </dl>

      <Link
        to="/clinic/risk-list"
        search={{ patient: row.patient.id }}
        className={cn(
          buttonVariants({ variant: 'primary', size: 'md' }),
          'group/button self-start',
        )}
      >
        Start with {row.patient.name}
        <VantiveChevrons />
      </Link>
    </section>
  )
}

/** The next patients in rank order. Each name opens that patient on Today's calls. */
function NextUp({
  rows,
  today,
  total,
  search,
}: {
  /** Each row with its rank on Today's calls, so the numbers match that list. */
  rows: { row: RiskListRow; rank: number }[]
  today: IsoDate
  total: number
  search: { filter?: 'new' }
}) {
  return (
    <section aria-labelledby="next-title" className="flex flex-col gap-2">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 id="next-title" className="text-card-title font-semibold">
          Next on your list
        </h2>
        <Link
          to="/clinic/risk-list"
          search={search}
          className="inline-flex min-h-11 items-center gap-1 rounded-md font-control text-sm font-bold text-primary outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          See all {total} calls
          <ChevronRight aria-hidden="true" strokeWidth={1.75} className="size-4" />
        </Link>
      </div>
      <ol className="divide-y rounded-xl border bg-card">
        {rows.map(({ row, rank }) => (
          <li key={row.patient.id}>
            <Link
              to="/clinic/risk-list"
              search={{ ...search, patient: row.patient.id }}
              className="grid min-h-11 grid-cols-[1.5rem_minmax(0,1fr)] items-center gap-x-3 gap-y-1 px-4 py-3 outline-none hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset sm:grid-cols-[1.5rem_minmax(0,1fr)_auto]"
            >
              <span className="text-sm text-muted-foreground tabular-nums">{rank}</span>
              <span className="flex min-w-0 flex-col">
                <span className="text-sm font-medium break-words">
                  {row.patient.name}
                  <span className="ml-2 font-normal text-muted-foreground">
                    {patientContext(row, today)}
                  </span>
                </span>
                <span className="text-sm text-muted-foreground">
                  {reasonLines(row).main ?? 'No reason given'}
                </span>
              </span>
              <span className="col-start-2 sm:col-start-3">
                <RiskBadge level={row.score.level} variant="plain" />
              </span>
            </Link>
          </li>
        ))}
      </ol>
    </section>
  )
}

/** The day in a few lines of text: no stat cards. Each line opens the matching view. */
function YourDay({
  rows,
  today,
  newOnly,
  title,
  callsBy,
}: {
  rows: RiskListRow[]
  today: IsoDate
  newOnly: boolean
  title: string
  /** For the manager: whose calls these are, e.g. "J. Alvarez". */
  callsBy?: string
}) {
  const progress = callProgress(rows)
  const high = rows.filter((r) => r.score.level === 'high').length
  const newStarters = rows.filter((r) => isNewPatient(r, today)).length
  const overdue = rows.filter((r) => clockState(r, today).overdueBy > 0).length

  const lines: { label: string; to: string; search?: Record<string, string> }[] = [
    {
      label: `${high} high risk`,
      to: '/clinic/risk-list',
      search: newOnly ? { filter: 'new' } : {},
    },
  ]
  if (!newOnly) {
    lines.push({
      label: `${newStarters} new starters`,
      to: '/clinic/risk-list',
      search: { filter: 'new' },
    })
  }
  lines.push({
    label: `${overdue} past the 5-day clock`,
    to: '/clinic/risk-list',
    search: { filter: 'overdue' },
  })

  return (
    <section aria-labelledby="day-title" className="flex flex-col gap-3 rounded-xl bg-muted p-5">
      <h2 id="day-title" className="text-card-title font-semibold">
        {title}
      </h2>
      <div>
        {callsBy && <p className="text-sm text-muted-foreground">{callsBy}’s calls</p>}
        <p className="font-medium">{progress.headline}</p>
        {progress.detail && <p className="text-sm text-muted-foreground">{progress.detail}</p>}
      </div>
      <ul className="divide-y border-t">
        {lines.map((line) => (
          <li key={line.label}>
            <Link
              to={line.to}
              search={line.search}
              className="flex min-h-11 items-center justify-between gap-2 rounded-md text-sm outline-none hover:text-primary focus-visible:ring-2 focus-visible:ring-ring"
            >
              {line.label}
              <ChevronRight
                aria-hidden="true"
                strokeWidth={1.75}
                className="size-4 shrink-0 text-muted-foreground"
              />
            </Link>
          </li>
        ))}
      </ul>
    </section>
  )
}

/**
 * The clinic manager owns day-5 escalations (J1-B2-b), so their home leads with
 * the task open longest, then the rest, then how the nurse's calls are going.
 */
function ManagerContent({
  data,
  escalations,
  escalationsFailed,
  onRetryEscalations,
}: {
  data: RiskListData
  escalations: EscalationsData | null
  escalationsFailed: boolean
  onRetryEscalations: () => void
}) {
  const { today } = data
  const rows = escalations?.rows ?? []
  const [first, ...rest] = rows

  return (
    <>
      <header className="flex flex-col gap-1">
        <h1 className="text-title font-semibold text-balance">Where to start today</h1>
        <p className="text-sm text-muted-foreground">
          {formatDay(today)}. Tasks from Dynamics 365 (simulated)
        </p>
      </header>

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(18rem,1fr)]">
        <div className="flex min-w-0 flex-col gap-6">
          {escalationsFailed ? (
            <ErrorState title="Escalations didn’t load" onRetry={onRetryEscalations}>
              No task was changed. Try again, or open Escalations from the menu.
            </ErrorState>
          ) : !escalations ? (
            <LoadingState>
              <div className="h-64 rounded-xl bg-muted" />
            </LoadingState>
          ) : first ? (
            <EscalationStart row={first} total={rows.length} />
          ) : (
            <EmptyState title="Nothing is past the 5-day clock">
              A task still open on day 5 comes to you here, with the nurse it was assigned to.
            </EmptyState>
          )}
          {rest.length > 0 && (
            <section aria-labelledby="more-escalations" className="flex flex-col gap-2">
              <h2 id="more-escalations" className="text-card-title font-semibold">
                Also past the 5-day clock
              </h2>
              <ul className="divide-y rounded-xl border bg-card">
                {rest.slice(0, 4).map((row) => (
                  <li key={row.taskId}>
                    <Link
                      to="/clinic/escalations"
                      className="grid min-h-11 grid-cols-[minmax(0,1fr)] items-center gap-x-3 gap-y-1 px-4 py-3 outline-none hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset sm:grid-cols-[minmax(0,1fr)_auto]"
                    >
                      <span className="flex min-w-0 flex-col">
                        <span className="text-sm font-medium break-words">{row.patient.name}</span>
                        <span className="text-sm text-muted-foreground">{escalationLine(row)}</span>
                      </span>
                      <RiskBadge level={row.level} variant="plain" />
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>
        {data.scored > 0 && (
          <YourDay
            rows={rankRows(data.rows, today)}
            today={today}
            newOnly={false}
            title="The team today"
            callsBy={STAFF[NURSE_ID]?.name}
          />
        )}
      </div>

      <p className="text-meta text-muted-foreground">
        Risk comes from remote monitoring data (simulated). The engine suggests. The care team and
        the nephrologist decide.
      </p>
    </>
  )
}

/** "J. Alvarez, open 7 days, 2 past the 5-day clock" */
function escalationLine(row: EscalationRow): string {
  const who = row.nurse ?? 'Nurse not on file'
  const past = `${row.daysPast} ${row.daysPast === 1 ? 'day' : 'days'} past the 5-day clock`
  return `${who}, open ${row.daysOpen} days, ${past}`
}

function EscalationStart({ row, total }: { row: EscalationRow; total: number }) {
  return (
    <section
      aria-labelledby="start-title"
      className="flex flex-col gap-5 rounded-xl border bg-card p-6"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex min-w-0 flex-col gap-1">
          <p className="text-sm text-muted-foreground">Open longest</p>
          <h2 id="start-title" className="text-section font-semibold break-words">
            {row.patient.name}
          </h2>
          <p className="text-sm text-risk-high">{escalationLine(row)}</p>
        </div>
        <RiskBadge level={row.level} />
      </div>
      <dl className="grid gap-4 border-t pt-4 sm:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <div className="flex min-w-0 flex-col gap-1">
          <dt className="text-sm text-muted-foreground">Why they were flagged</dt>
          <dd className="text-base">
            {row.topReason ?? 'The engine gave no reason for this flag.'}
          </dd>
        </div>
        <div className="flex min-w-0 flex-col gap-1">
          <dt className="text-sm text-muted-foreground">Suggested next step</dt>
          <dd className="text-base">{row.suggestedNextStep.text}</dd>
        </div>
      </dl>
      <Link
        to="/clinic/escalations"
        className={cn(
          buttonVariants({ variant: 'primary', size: 'md' }),
          'group/button self-start',
        )}
      >
        Review {total === 1 ? 'the escalation' : `all ${total} escalations`}
        <VantiveChevrons />
      </Link>
    </section>
  )
}

function HomeSkeleton() {
  return (
    <LoadingState>
      <div className="flex flex-col gap-6">
        <div className="flex flex-col gap-2">
          <div className="h-8 w-72 rounded-lg bg-muted" />
          <div className="h-4 w-56 rounded-lg bg-muted" />
        </div>
        <div className="grid gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(18rem,1fr)]">
          <div className="flex flex-col gap-6">
            <div className="h-64 rounded-xl bg-muted" />
            <div className="h-56 rounded-xl bg-muted" />
          </div>
          <div className="h-64 rounded-xl bg-muted" />
        </div>
      </div>
    </LoadingState>
  )
}
