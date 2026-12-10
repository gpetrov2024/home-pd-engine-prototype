import { useQueries, useQuery } from '@tanstack/react-query'
import { Link } from '@tanstack/react-router'
import { ChevronRight } from 'lucide-react'
import type { ReactNode } from 'react'
import { useSession } from '@/app/session'
import type { IsoDate, Treatment } from '@/contracts/domain'
import { fetchKpis, fetchNotices, fetchPatientDetail, type Kpis } from '@/mocks/api'
import { Breadcrumb } from '@/ui/breadcrumb'
import { Disclosure } from '@/ui/motion'
import { patientTransitionName } from '@/ui/motion-utils'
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
import {
  ClockChart,
  NightKey,
  NightStrip,
  NightStripSkeleton,
  PatientFinder,
  QueueTable,
  StatusStrip,
  type StripCell,
} from './dashboard-parts'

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

  // Each patient's nights, under the panel's own key: the night squares here and the
  // patient panel on Today's calls share one request, so the panel opens already filled.
  const details = useQueries({
    queries: ranked.map((row) => ({
      queryKey: ['clinic-risk-list', 'patient', row.patient.id],
      queryFn: () => fetchPatientDetail(row.patient.id),
      staleTime: 60_000,
    })),
  })
  const nightsFor = (patientId: string) =>
    details[ranked.findIndex((r) => r.patient.id === patientId)]?.data?.nights

  const progress = callProgress(ranked)
  const done = ranked.length - waiting.length
  const high = ranked.filter((r) => r.score.level === 'high' && r.call.state !== 'done').length
  const newStarters = ranked.filter((r) => isNewPatient(r, today)).length
  const overdue = ranked.filter((r) => clockState(r, today).overdueBy > 0).length

  const cells: StripCell[] = [
    {
      label: 'Calls done',
      value: `${done} of ${ranked.length}`,
      detail: progress.detail ?? 'All done for today',
      search: listSearch,
      progress: { done, total: ranked.length },
    },
    {
      label: 'High risk',
      value: String(high),
      detail: high === 1 ? 'Waiting for a call' : 'Waiting for calls',
      search: listSearch,
      tone: high > 0 ? 'high' : 'default',
    },
    {
      label: 'New starters',
      value: String(newStarters),
      detail: 'Day 0 to 90 on home PD',
      search: { filter: 'new' },
    },
    {
      label: 'Past the 5-day clock',
      value: String(overdue),
      detail: overdue === 0 ? 'Nothing has gone to the manager' : 'Gone to the clinic manager',
      search: { filter: 'overdue' },
      tone: overdue > 0 ? 'high' : 'default',
    },
  ]

  return (
    <>
      <DashboardHeader
        title={newOnly ? 'Your new starters today' : 'Today'}
        today={today}
        source="Sharesource (simulated)"
        finder={data.scored > 0 ? <PatientFinder rows={ranked} today={today} /> : undefined}
      />

      {data.scored === 0 ? (
        <EmptyState title="No risk scores yet">
          The engine scores each patient after a night of treatment data comes in from Sharesource
          (simulated). Anyone who needs a call will show up here the next morning.
        </EmptyState>
      ) : (
        <>
          <StatusStrip cells={newOnly ? cells.filter((c) => c.label !== 'New starters') : cells} />
          <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(18rem,1fr)]">
            <div className="flex min-w-0 flex-col gap-6">
              {first ? (
                <StartCard row={first} today={today} nights={nightsFor(first.patient.id)} />
              ) : (
                <EmptyState title="Every call on today’s list is done">
                  New flags arrive each morning after the overnight treatment data comes in.
                </EmptyState>
              )}
              {next.length > 0 && (
                <section aria-labelledby="next-title" className="flex flex-col gap-3">
                  <div className="flex flex-wrap items-end justify-between gap-x-4 gap-y-2">
                    <div>
                      <h2 id="next-title" className="text-card-title font-semibold">
                        Next on your list
                      </h2>
                      <NightKey />
                    </div>
                    <Link
                      to="/clinic/risk-list"
                      search={listSearch}
                      className="group/link inline-flex min-h-11 items-center gap-1 rounded-md font-control text-sm font-bold text-primary outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    >
                      See all {waiting.length} calls
                      <ChevronRight
                        aria-hidden="true"
                        strokeWidth={1.75}
                        className="size-4 transition-transform duration-160 ease-brand group-hover/link:translate-x-0.5"
                      />
                    </Link>
                  </div>
                  <QueueTable
                    rows={next.map((row) => ({ row, rank: ranked.indexOf(row) + 1 }))}
                    today={today}
                    nights={nightsFor}
                    search={listSearch}
                  />
                </section>
              )}
            </div>
            <div className="flex min-w-0 flex-col gap-6">
              <ClockChart rows={ranked} today={today} />
              <MorningNotices />
            </div>
          </div>
        </>
      )}

      <DecisionFootnote who="You and the nephrologist decide." />
    </>
  )
}

/** Breadcrumb, title, the sync line, and the patient finder on the right. */
function DashboardHeader({
  title,
  today,
  source,
  finder,
}: {
  title: string
  today: IsoDate
  source: string
  finder?: ReactNode
}) {
  return (
    <header className="flex flex-col gap-3">
      <Breadcrumb items={[{ label: 'Clinic' }, { label: 'Home' }]} />
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="flex min-w-0 flex-col gap-1">
          <h1 className="text-title font-semibold text-balance">{title}</h1>
          <p className="flex flex-wrap items-center gap-x-2 text-sm text-muted-foreground">
            <time dateTime={today}>{formatDay(today)}</time>
            <span className="inline-flex items-center gap-1.5">
              <span aria-hidden="true" className="size-2 rounded-full bg-risk-ok" />
              Synced 6:00 am from {source}
            </span>
          </p>
        </div>
        {finder}
      </div>
    </header>
  )
}

function DecisionFootnote({ who }: { who: string }) {
  return (
    <p className="text-meta text-muted-foreground">
      Risk comes from remote monitoring data (simulated). The engine suggests. {who}
    </p>
  )
}

/** Teams notices from this morning (simulated), newest first: what arrived overnight. */
function MorningNotices() {
  const notices = useQuery({ queryKey: ['clinic-home', 'notices'], queryFn: () => fetchNotices() })
  return (
    <section
      aria-labelledby="notices-title"
      className="flex flex-col gap-3 rounded-xl border bg-card p-5"
    >
      <div>
        <h2 id="notices-title" className="text-card-title font-semibold">
          Overnight flags
        </h2>
        <p className="text-meta text-muted-foreground">Sent to you in Teams (simulated)</p>
      </div>
      {notices.isPending ? (
        <LoadingState lines={3} />
      ) : notices.isError ? (
        <p className="text-sm text-muted-foreground">
          Teams notices didn’t load. The list above is still current.
        </p>
      ) : notices.data.notices.length === 0 ? (
        <p className="text-sm text-muted-foreground">No new flags came in overnight.</p>
      ) : (
        <ul className="flex flex-col divide-y">
          {notices.data.notices.slice(0, 4).map((n) => (
            <li
              key={n.id}
              className="flex items-start justify-between gap-3 py-2 first:pt-0 last:pb-0"
            >
              <span className="min-w-0 text-sm">
                <span className="font-medium">{n.patientName}</span>
                <span className="block text-meta text-muted-foreground">
                  {n.reasons[0]?.label ?? 'Flagged by the engine'}
                </span>
              </span>
              <RiskBadge level={n.level} variant="plain" />
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}

/**
 * The top-ranked patient still waiting for a call, with the one primary action on
 * the page. The heaviest block on screen: thicker edge, the name at section size
 * and the reason at body size. Extra reasons wait behind "More reasons".
 */
function StartCard({
  row,
  today,
  nights,
}: {
  row: RiskListRow
  today: IsoDate
  nights?: Treatment[]
}) {
  const reasons = reasonLines(row)
  const { day, overdueBy } = clockState(row, today)

  return (
    <section
      aria-labelledby="start-title"
      className="flex flex-col gap-5 rounded-xl border-2 border-foreground/15 bg-card p-6"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex min-w-0 flex-col gap-1">
          <p className="text-sm text-muted-foreground">Start here</p>
          <h2
            id="start-title"
            className="text-section font-semibold break-words"
            style={{ viewTransitionName: patientTransitionName(row.patient.id) }}
          >
            {row.patient.name}
          </h2>
          <p className="text-sm text-muted-foreground">{patientContext(row, today)}</p>
        </div>
        <RiskBadge level={row.score.level} />
      </div>

      <dl className="grid gap-4 border-t pt-4 sm:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <div className="flex min-w-0 flex-col gap-1">
          <dt className="text-sm text-muted-foreground">Why they were flagged</dt>
          <dd className="text-base font-medium">
            {reasons.main ?? 'The engine gave no reason for this flag.'}
          </dd>
          {reasons.also && (
            <dd>
              <Disclosure
                summary={<span className="text-sm">More reasons</span>}
                triggerClassName="text-muted-foreground"
              >
                <p className="text-sm text-muted-foreground">Also: {reasons.also}</p>
              </Disclosure>
            </dd>
          )}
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

      <div className="flex flex-col gap-2 border-t pt-4">
        <p className="text-sm text-muted-foreground">Last 7 nights</p>
        {nights ? <NightStrip nights={nights} /> : <NightStripSkeleton />}
      </div>

      <Link
        to="/clinic/risk-list"
        search={{ patient: row.patient.id }}
        viewTransition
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
      <DashboardHeader title="Today" today={today} source="Dynamics 365 (simulated)" />
      <PilotCounts />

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

      <DecisionFootnote who="The nurse and the nephrologist decide." />
    </>
  )
}

/**
 * The pilot's own counts for the manager, from this demo's simulated tasks
 * (Power BI, simulated). Counts only: no rates, no outcomes from research.
 */
function PilotCounts() {
  const kpis = useQuery({ queryKey: ['clinic-home', 'kpis'], queryFn: () => fetchKpis() })
  const items: { label: string; value: (k: Kpis) => number }[] = [
    { label: 'Flags raised', value: (k) => k.flagsRaised },
    { label: 'Contacted within 5 days', value: (k) => k.contactedWithin5Days },
    { label: 'Open tasks', value: (k) => k.openTasks },
    { label: 'Escalated to you', value: (k) => k.escalatedTasks },
    { label: 'Marked not at risk', value: (k) => k.dismissedNotAtRisk },
    { label: 'Exits coded', value: (k) => k.exitsCoded },
  ]
  return (
    <section aria-labelledby="pilot-title" className="flex flex-col gap-2">
      <h2 id="pilot-title" className="text-sm text-muted-foreground">
        Pilot so far, from Power BI (simulated)
      </h2>
      {kpis.isError ? (
        <p className="text-sm text-muted-foreground">
          Pilot counts didn’t load. Tasks below are still current.
        </p>
      ) : (
        <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-xl border bg-border sm:grid-cols-3 xl:grid-cols-6">
          {items.map((item) => (
            <div
              key={item.label}
              className="flex min-h-20 flex-col justify-between gap-1 bg-card px-4 py-3"
            >
              <dt className="text-meta text-muted-foreground">{item.label}</dt>
              <dd className="text-section font-semibold tabular-nums">
                {kpis.data ? (
                  item.value(kpis.data)
                ) : (
                  <span aria-hidden="true" className="block h-7 w-10 rounded-md bg-muted" />
                )}
              </dd>
            </div>
          ))}
        </dl>
      )}
    </section>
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
  // The same blocks, at the same sizes, as the loaded dashboard, so nothing moves when data lands.
  return (
    <LoadingState>
      <div className="flex flex-col gap-6">
        <div className="flex flex-col gap-3">
          <div className="h-4 w-28 rounded-lg bg-muted" />
          <div className="h-9 w-48 rounded-lg bg-muted" />
          <div className="h-5 w-72 max-w-full rounded-lg bg-muted" />
        </div>
        <div className="h-56 rounded-xl bg-muted lg:h-28" />
        <div className="grid gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(18rem,1fr)]">
          <div className="flex flex-col gap-6">
            <div className="h-80 rounded-xl bg-muted" />
            <div className="h-64 rounded-xl bg-muted" />
          </div>
          <div className="flex flex-col gap-6">
            <div className="h-64 rounded-xl bg-muted" />
            <div className="h-56 rounded-xl bg-muted" />
          </div>
        </div>
      </div>
    </LoadingState>
  )
}
