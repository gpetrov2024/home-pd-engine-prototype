import { LoadingState } from '@/ui/states'

function Bar({ className }: { className: string }) {
  // bg-secondary, not the shared bg-muted, which matches the card in dark mode.
  return <div className={`h-4 rounded-lg bg-secondary ${className}`} />
}

/** Grey blocks in the shape of a trip card, so nothing jumps when it loads. */
export function TripsSkeleton() {
  return (
    <div className="mt-6 rounded-xl border bg-card p-4 md:p-6">
      <LoadingState>
        <div className="flex flex-col gap-4">
          <Bar className="w-40" />
          <div className="grid gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
            <div className="flex flex-col gap-2">
              <Bar className="w-56 max-w-full" />
              <Bar className="w-64 max-w-full" />
              <Bar className="w-48 max-w-full" />
            </div>
            <div className="h-32 rounded-lg bg-secondary" />
          </div>
          <div className="h-11 w-full rounded-full bg-secondary sm:w-64" />
        </div>
      </LoadingState>
    </div>
  )
}
