import { useQuery, useQueryClient } from '@tanstack/react-query'
import { Breadcrumb } from '@/ui/breadcrumb'
import { getRouteApi } from '@tanstack/react-router'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import type { EventName } from '@/contracts/events'
import { on } from '@/engine/events'
import { EmptyState, ErrorState } from '@/ui/states'
import { SavedConfirmation } from '../task/SavedConfirmation'
import { approvedText, waitingText } from './content'
import { loadTrips } from './load'
import { TripCard } from './TripCard'
import { TripsSkeleton } from './TripsSkeleton'

/**
 * Trips (J3-X-a): the nurse sees a patient's trip request and approves the trip
 * and the airline letter. Owner: Theo. No hero frame of its own, so it follows
 * the clinic screens' type and spacing.
 */

const route = getRouteApi('/clinic/trips')

const QUERY_KEY = 'clinic-trips'

const REFRESH_ON: EventName[] = ['trip.requested', 'trip.approved', 'demo.reset']

export function Trips() {
  const { state: preview } = route.useSearch()
  const queryClient = useQueryClient()
  const query = useQuery({
    queryKey: [QUERY_KEY, preview],
    queryFn: () => loadTrips(preview),
    retry: preview ? false : undefined,
  })
  const [saved, setSaved] = useState<string | null>(null)
  const confirmation = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const refresh = () => void queryClient.invalidateQueries({ queryKey: [QUERY_KEY] })
    const offs = REFRESH_ON.map((name) => on(name, refresh))
    return () => offs.forEach((off) => off())
  }, [queryClient])

  useEffect(() => {
    // The approve button is gone once the trip is approved, so focus moves to the message.
    if (saved) confirmation.current?.focus()
  }, [saved])

  if (query.isPending) {
    return (
      <PageShell>
        <TripsSkeleton />
      </PageShell>
    )
  }
  if (query.isError) {
    return (
      <PageShell>
        <div className="mt-6">
          <ErrorState title="Trips didn’t load" onRetry={() => void query.refetch()}>
            The simulated Dynamics 365 service didn’t answer. No trips were changed. Try again in a
            moment.
          </ErrorState>
        </div>
      </PageShell>
    )
  }

  const { waiting, approved, today } = query.data
  const onApproved = (name: string) => setSaved(approvedText(name))
  return (
    <PageShell
      aside={
        waiting.length > 0 && (
          <p className="font-medium md:text-right">{waitingText(waiting.length)}</p>
        )
      }
    >
      <SavedConfirmation ref={confirmation} message={saved} />
      {waiting.length === 0 && approved.length === 0 ? (
        <div className="mt-6">
          <EmptyState title="No trips to approve">
            A trip shows up here when a patient plans one in MyPD.
          </EmptyState>
        </div>
      ) : (
        <>
          <TripSection title="Waiting for you" items={waiting.length}>
            {waiting.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                Nothing waiting. Every trip is approved.
              </p>
            ) : (
              <ul className="space-y-4">
                {waiting.map((item) => (
                  <TripCard
                    key={item.approval.tripId}
                    item={item}
                    today={today}
                    onApproved={onApproved}
                  />
                ))}
              </ul>
            )}
          </TripSection>
          {approved.length > 0 && (
            <TripSection title="Approved" items={approved.length}>
              <ul className="space-y-4">
                {approved.map((item) => (
                  <TripCard
                    key={item.approval.tripId}
                    item={item}
                    today={today}
                    onApproved={onApproved}
                  />
                ))}
              </ul>
            </TripSection>
          )}
        </>
      )}
    </PageShell>
  )
}

function TripSection({
  title,
  items,
  children,
}: {
  title: string
  items: number
  children: ReactNode
}) {
  const id = `trips-${title.toLowerCase().replace(/\s+/g, '-')}`
  return (
    <section aria-labelledby={id} className="mt-8">
      <h2 id={id} className="text-section font-semibold">
        {title}{' '}
        <span className="text-muted-foreground tabular-nums">
          <span aria-hidden="true">{items}</span>
          <span className="sr-only">
            , {items} {items === 1 ? 'trip' : 'trips'}
          </span>
        </span>
      </h2>
      <div className="mt-4">{children}</div>
    </section>
  )
}

function PageShell({ aside, children }: { aside?: ReactNode; children: ReactNode }) {
  return (
    <section className="mx-auto max-w-344 px-4 py-6 md:px-8">
      <Breadcrumb
        className="mb-3"
        items={[{ label: 'Clinic', to: '/clinic' }, { label: 'Trips' }]}
      />
      <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div>
          <h1 className="text-title font-semibold text-balance">Trips</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Trips your patients planned in MyPD, with their airline letters
          </p>
          <p className="mt-1 text-meta text-muted-foreground">
            Trip details from the Global Travel Club (simulated)
          </p>
        </div>
        {aside}
      </div>
      {children}
      <p className="mt-6 text-meta text-muted-foreground">
        You approve each trip and letter. Supplies go out through the Vantive travel team
        (simulated).
      </p>
    </section>
  )
}
