import { EmptyState, LoadingState } from '@/ui/states'
import type { ListSituation } from './load'

/** Loading and empty versions of the worklist card (revised v3 hero screen). */

function Bar({ className }: { className: string }) {
  return <div className={`h-4 rounded-lg bg-secondary ${className}`} />
}

/** Grey blocks in the shape of the filters and the first rows, so nothing jumps when they load. */
export function WorklistSkeleton() {
  return (
    <div className="mt-6 overflow-hidden rounded-xl border bg-card">
      <LoadingState>
        <div className="flex gap-2 px-2 pt-3">
          <div className="h-11 w-16 rounded-full bg-secondary" />
          <div className="h-11 w-32 rounded-full bg-secondary" />
          <div className="h-11 w-24 rounded-full bg-secondary" />
        </div>
        <div className="px-4 pt-4">
          <Bar className="w-24" />
        </div>
        <div className="divide-y">
          {[0, 1, 2, 3].map((i) => (
            <div
              key={i}
              className="grid grid-cols-[2rem_minmax(0,1fr)] gap-x-3 gap-y-3 px-4 py-4 sm:grid-cols-[2rem_minmax(0,1fr)_auto] sm:gap-x-4"
            >
              <Bar className="w-4" />
              <div className="flex flex-col gap-2">
                <Bar className="w-40" />
                <Bar className="w-64 max-w-full" />
              </div>
              <div className="col-start-2 flex flex-col gap-2 sm:col-start-3 sm:items-end">
                <Bar className="w-20" />
                <Bar className="w-24" />
              </div>
            </div>
          ))}
        </div>
      </LoadingState>
    </div>
  )
}

/** What the nurse sees when there is nobody to call, and when that will change. */
export function NoCalls({
  situation,
  caseload,
}: {
  situation: Exclude<ListSituation, 'flagged'>
  caseload: number
}) {
  return (
    <div className="mt-6">
      {situation === 'no-caseload' && (
        <EmptyState title="No patients assigned to you">
          Patients show up here once they’re on your caseload.
        </EmptyState>
      )}
      {situation === 'not-scored-yet' && (
        <EmptyState title="No risk scores yet">
          The engine scores each patient after a night of treatment data comes in from Sharesource
          (simulated). Anyone who needs a call will show up here the next morning.
        </EmptyState>
      )}
      {situation === 'none-flagged' && (
        <EmptyState title="No calls needed today">
          All {caseload} {caseload === 1 ? 'patient' : 'patients'} on your caseload are on track.
          Anyone the engine flags after tonight’s data comes in will show up here.
        </EmptyState>
      )}
    </div>
  )
}
