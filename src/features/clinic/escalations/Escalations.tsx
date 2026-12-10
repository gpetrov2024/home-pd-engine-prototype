import { useQuery, useQueryClient } from '@tanstack/react-query'
import { Breadcrumb } from '@/ui/breadcrumb'
import { getRouteApi } from '@tanstack/react-router'
import { useEffect, type ReactNode } from 'react'
import type { EventName } from '@/contracts/events'
import { on } from '@/engine/events'
import { EmptyState, ErrorState } from '@/ui/states'
import { formatDay } from '../risk-list/header-parts'
import { EscalationList } from './EscalationList'
import { EscalationsSkeleton } from './EscalationsSkeleton'
import { loadEscalations } from './load'
import { countText } from './text'

/**
 * Escalations (J1-B2-b): every nurse task still open after day 5, for the clinic manager.
 * Owner: Theo. No hero frame of its own, so it follows the escalation banner on the
 * revised v3 hero screen. The weekly huddle summary is not built yet.
 */

const route = getRouteApi('/clinic/escalations')

const QUERY_KEY = 'clinic-escalations'

/** Engine events that add or remove an escalated task. */
const REFRESH_ON: EventName[] = [
  'sim.day.advanced',
  'task.escalated',
  'task.closed',
  // An exit or a consent withdrawal closes the patient's task, without a 'task.closed'.
  'patient.exited',
  'consent.withdrawn',
  'demo.reset',
]

export function Escalations() {
  const { state: preview } = route.useSearch()
  const queryClient = useQueryClient()
  const query = useQuery({
    queryKey: [QUERY_KEY, preview],
    queryFn: () => loadEscalations(preview),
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
        <EscalationsSkeleton />
      </PageShell>
    )
  }
  if (query.isError) {
    return (
      <PageShell>
        <div className="mt-6">
          <ErrorState title="Escalations didn’t load" onRetry={() => void query.refetch()}>
            The simulated Dynamics 365 service didn’t answer. No tasks were changed. Try again in a
            moment.
          </ErrorState>
        </div>
      </PageShell>
    )
  }

  const { rows, today } = query.data
  return (
    <PageShell
      subtitle={`${formatDay(today)}. Nurse tasks still open after day 5, longest open first`}
      aside={
        rows.length > 0 && <p className="font-medium md:text-right">{countText(rows.length)}</p>
      }
    >
      {/* Always on the page, so a screen reader hears when a new task arrives. */}
      <p className="sr-only" aria-live="polite">
        {rows.length > 0 ? countText(rows.length) : ''}
      </p>
      {rows.length > 0 ? (
        <div className="mt-6 overflow-hidden rounded-xl border bg-card">
          <EscalationList rows={rows} />
        </div>
      ) : (
        <div className="mt-6">
          <EmptyState title="No tasks past day 5">
            A task shows up here when it’s still open after its 5 days. Right now every task is
            within its clock.
          </EmptyState>
        </div>
      )}
    </PageShell>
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
        items={[{ label: 'Clinic', to: '/clinic' }, { label: 'Escalations' }]}
      />
      <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div>
          <h1 className="text-title font-semibold text-balance">Escalations</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {subtitle ?? 'Nurse tasks still open after day 5'}
          </p>
          <p className="mt-1 text-meta text-muted-foreground">
            Tasks from Dynamics 365 (simulated)
          </p>
        </div>
        {aside}
      </div>
      {children}
      <p className="mt-6 text-meta text-muted-foreground">
        The engine suggests. The nurse and nephrologist decide.
      </p>
    </section>
  )
}
