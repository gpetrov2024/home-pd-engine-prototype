import { LoadingState } from '@/ui/states'

function Bar({ className }: { className: string }) {
  // bg-secondary, not the shared bg-muted, which matches the card in dark mode.
  return <div className={`h-4 rounded-lg bg-secondary ${className}`} />
}

/** Grey blocks in the shape of the first rows, so nothing jumps when they load. */
export function EscalationsSkeleton() {
  return (
    <div className="mt-6 overflow-hidden rounded-xl border bg-card">
      <LoadingState>
        <div className="divide-y">
          {[0, 1, 2].map((i) => (
            <div
              key={i}
              className="grid gap-x-6 gap-y-3 px-4 py-4 lg:grid-cols-[minmax(0,1fr)_12rem_13rem]"
            >
              <div className="flex flex-col gap-2">
                <Bar className="w-40" />
                <Bar className="w-28" />
                <Bar className="w-64 max-w-full" />
              </div>
              <div className="flex flex-col gap-2 lg:items-end">
                <Bar className="w-24" />
                <Bar className="w-32" />
              </div>
              <div className="h-11 rounded-full bg-secondary lg:w-40 lg:justify-self-end" />
            </div>
          ))}
        </div>
      </LoadingState>
    </div>
  )
}
