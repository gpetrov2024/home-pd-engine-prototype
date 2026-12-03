import { useMutation, useQueryClient } from '@tanstack/react-query'
import { CircleCheck, Clock } from 'lucide-react'
import type { IsoDate } from '@/contracts/domain'
import { Button } from '@/ui/button'
import { formatDay } from '../risk-list/header-parts'
import { NURSE_ID, STAFF } from '../risk-list/staff'
import { approveTrip } from './api'
import { airlineLetter, placeText, tripDates } from './content'
import type { TripItem } from './load'

const NURSE_NAME = STAFF[NURSE_ID]?.name ?? 'PD nurse'

/** One trip request: the trip, the airline letter and one action, approve (J3-X-a). */
export function TripCard({
  item,
  today,
  onApproved,
}: {
  item: TripItem
  today: IsoDate | null
  onApproved: (name: string) => void
}) {
  const { approval, trip } = item
  const name = item.patientName ?? 'Patient not on file'
  const approved = Boolean(approval.approvedOn)
  const queryClient = useQueryClient()
  const approve = useMutation({
    mutationFn: () => {
      if (!today) throw new Error('No simulated date')
      return approveTrip(approval.tripId, NURSE_ID, today)
    },
    // Wait for the list to refresh, so the message and the moved card appear together.
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['clinic-trips'] })
      onApproved(name)
    },
  })
  const canApprove = trip !== null && today !== null

  return (
    <li className="rounded-xl border bg-card p-4 md:p-6">
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <h3 className="text-card-title font-semibold break-words">{name}</h3>
        {approved ? (
          <p className="flex items-center gap-1.5 text-sm font-medium">
            <CircleCheck aria-hidden="true" strokeWidth={1.75} className="size-4 text-risk-ok" />
            Approved{approval.approvedOn ? ` ${formatDay(approval.approvedOn)}` : ''}
          </p>
        ) : (
          <p className="flex items-center gap-1.5 text-sm font-medium">
            <Clock aria-hidden="true" strokeWidth={1.75} className="size-4" />
            Waiting for your approval
          </p>
        )}
      </div>

      <div className="mt-4 grid gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
        {trip ? (
          <dl className="grid content-start grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-2 text-sm">
            <dt className="text-muted-foreground">Trip</dt>
            <dd className="break-words">{trip.label}</dd>
            <dt className="text-muted-foreground">Dates</dt>
            <dd>{tripDates(trip.departOn, trip.returnOn)}</dd>
            <dt className="text-muted-foreground">Staying in</dt>
            <dd className="break-words">{placeText(trip.destination)}</dd>
            <dt className="text-muted-foreground">Supplies</dt>
            <dd>
              Travel order sized from the prescription, sent to the Global Travel Club (simulated)
            </dd>
          </dl>
        ) : (
          <p className="text-sm text-muted-foreground">
            The trip details didn’t load from the Global Travel Club (simulated).
          </p>
        )}

        {trip && !approved && (
          <section
            aria-labelledby={`letter-${approval.tripId}`}
            className="rounded-lg bg-secondary p-4"
          >
            <h4 id={`letter-${approval.tripId}`} className="text-sm font-semibold">
              Airline letter (simulated)
            </h4>
            <div className="mt-2 max-w-prose space-y-2 text-sm">
              {airlineLetter(name, trip, NURSE_NAME).map((line) => (
                <p key={line}>{line}</p>
              ))}
            </div>
          </section>
        )}
        {approved && (
          <p className="text-sm text-muted-foreground">
            The airline letter is approved with the trip.
          </p>
        )}
      </div>

      {!approved && (
        <div className="mt-6 flex flex-col gap-2 sm:items-start">
          <Button
            forward
            disabled={!canApprove || approve.isPending}
            onClick={() => approve.mutate()}
            className="w-full sm:w-auto"
          >
            {approve.isPending ? 'Approving…' : 'Approve trip and airline letter'}
          </Button>
          {!canApprove && (
            <p className="text-sm text-muted-foreground">
              The trip can’t be approved until its details load. Try again in a moment.
            </p>
          )}
          {approve.isError && (
            <p role="alert" className="text-sm text-risk-high">
              The approval didn’t save. Nothing was changed. Try again.
            </p>
          )}
        </div>
      )}
    </li>
  )
}
