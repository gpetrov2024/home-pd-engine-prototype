import { useQuery, useQueryClient } from '@tanstack/react-query'
import { Breadcrumb } from '@/ui/breadcrumb'
import { getRouteApi } from '@tanstack/react-router'
import { useEffect, type ReactNode } from 'react'
import type { EventName } from '@/contracts/events'
import { on } from '@/engine/events'
import { EmptyState, ErrorState } from '@/ui/states'
import { formatDay } from '../risk-list/header-parts'
import { loadNewPatients, type Stage } from './load'
import { NewPatientItem } from './NewPatientRow'
import { NewPatientsSkeleton } from './NewPatientsSkeleton'
import { earlyText, stageCountText, totalText } from './text'

/**
 * New patients (J2-B2-b): the nurse's patients in their first 90 days on home PD,
 * by stage, with early flags from the tighter new-patient thresholds (J2-B2-a).
 * Owner: Theo. No hero frame of its own, so it follows the "Day 21 of 90" line and
 * the "New starters" filter on the revised v3 hero screen.
 */

const route = getRouteApi('/clinic/new-patients')

const QUERY_KEY = 'clinic-new-patients'

const REFRESH_ON: EventName[] = [
  'sim.day.advanced',
  'flag.raised',
  'task.closed',
  'patient.exited',
  'consent.withdrawn',
  'demo.reset',
]

export function NewPatients() {
  const { state: preview } = route.useSearch()
  const queryClient = useQueryClient()
  const query = useQuery({
    queryKey: [QUERY_KEY, preview],
    queryFn: () => loadNewPatients(preview),
    retry: preview ? false : undefined,
  })

  useEffect(() => {
    const refresh = () => void queryClient.invalidateQueries({ queryKey: [QUERY_KEY] })
    const offs = REFRESH_ON.map((name) => on(name, refresh))
    return () => offs.forEach((off) => off())
  }, [queryClient])

  if (query.isPending) {
    return (
      <PageShell>
        <NewPatientsSkeleton />
      </PageShell>
    )
  }
  if (query.isError) {
    return (
      <PageShell>
        <div className="mt-6">
          <ErrorState title="New patients didn’t load" onRetry={() => void query.refetch()}>
            The simulated Fabric service didn’t answer. No patient records were changed. Try again
            in a moment.
          </ErrorState>
        </div>
      </PageShell>
    )
  }

  const { stages, total, earlyFlags, today } = query.data
  return (
    <PageShell
      subtitle={`${formatDay(today)}. Patients in their first 90 days on home PD, by stage`}
      aside={
        total > 0 && (
          <div className="md:text-right">
            <p className="font-medium">{totalText(total)}</p>
            <p className="text-meta text-muted-foreground">{earlyText(earlyFlags)}</p>
          </div>
        )
      }
    >
      <p className="sr-only" aria-live="polite">
        {total > 0 ? `${totalText(total)}, ${earlyText(earlyFlags)}` : ''}
      </p>
      {total === 0 ? (
        <div className="mt-6">
          <EmptyState title="No patients in their first 90 days">
            A patient shows up here from their first day on home PD until day 90.
          </EmptyState>
        </div>
      ) : (
        stages.map((stage) => <StageSection key={stage.label} stage={stage} />)
      )}
    </PageShell>
  )
}

function StageSection({ stage }: { stage: Stage }) {
  const id = `stage-${stage.from}`
  return (
    <section aria-labelledby={id} className="mt-8">
      <h2 id={id} className="text-section font-semibold">
        {stage.label}{' '}
        <span className="text-muted-foreground tabular-nums">
          <span aria-hidden="true">{stage.rows.length}</span>
          <span className="sr-only">, {stageCountText(stage.rows.length)}</span>
        </span>
      </h2>
      {stage.rows.length === 0 ? (
        <p className="mt-2 text-sm text-muted-foreground">No patients in these days right now.</p>
      ) : (
        <ul className="mt-4 divide-y overflow-hidden rounded-xl border bg-card">
          {stage.rows.map((row) => (
            <NewPatientItem key={row.id} row={row} />
          ))}
        </ul>
      )}
    </section>
  )
}

function PageShell({
  subtitle,
  aside,
  children,
}: {
  subtitle?: string
  aside?: ReactNode
  children: ReactNode
}) {
  return (
    <section className="mx-auto max-w-344 px-4 py-6 md:px-8">
      <Breadcrumb
        className="mb-3"
        items={[{ label: 'Clinic', to: '/clinic' }, { label: 'New patients' }]}
      />
      <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div>
          <h1 className="text-title font-semibold text-balance">New patients</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {subtitle ?? 'Patients in their first 90 days on home PD, by stage'}
          </p>
          <p className="mt-1 text-meta text-muted-foreground">
            Scored nightly from Sharesource (simulated), with tighter thresholds for the first 90
            days
          </p>
        </div>
        {aside}
      </div>
      {children}
      <p className="mt-6 text-meta text-muted-foreground">
        The engine suggests. You and the nephrologist decide.
      </p>
    </section>
  )
}
