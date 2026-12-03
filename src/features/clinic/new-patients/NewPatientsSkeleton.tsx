import { LoadingState } from '@/ui/states'

function Bar({ className }: { className: string }) {
  // bg-secondary, not the shared bg-muted, which matches the card in dark mode.
  return <div className={`h-4 rounded-lg bg-secondary ${className}`} />
}

/** Grey blocks in the shape of a stage and its rows, so nothing jumps when they load. */
export function NewPatientsSkeleton() {
  return (
    <div className="mt-8">
      <LoadingState>
        <Bar className="mb-4 w-36" />
        <div className="divide-y overflow-hidden rounded-xl border bg-card">
          {[0, 1, 2].map((i) => (
            <div
              key={i}
              className="grid gap-x-6 gap-y-3 px-4 py-4 lg:grid-cols-[14rem_minmax(0,1fr)_13rem]"
            >
              <div className="flex flex-col gap-2">
                <Bar className="w-32" />
                <Bar className="w-24" />
              </div>
              <div className="flex flex-col gap-2">
                <Bar className="w-28" />
                <Bar className="w-64 max-w-full" />
              </div>
            </div>
          ))}
        </div>
      </LoadingState>
    </div>
  )
}
