import type { TreatmentStatus } from '@/contracts/domain'
import { cn } from '@/lib/utils'
import { nightsSummary } from './rows'

/**
 * The last 14 nights as small bars: full height for complete, half for ended
 * early, a stub for skipped, and a dashed outline when no data has arrived.
 * The height carries the meaning, not only the color, and the visible summary
 * below says the same thing in words.
 */
const BAR: Record<TreatmentStatus, string> = {
  complete: 'h-5 bg-risk-ok',
  short: 'h-2.5 bg-risk-medium',
  skipped: 'h-[3px] bg-risk-high',
}

export function NightStrip({ nights }: { nights: (TreatmentStatus | null)[] }) {
  return (
    <div>
      <div aria-hidden="true" className="flex h-5 items-end gap-[3px]">
        {nights.map((night, i) => (
          <span
            key={i}
            className={cn(
              'w-2 shrink-0 rounded-[2px]',
              night ? BAR[night] : 'h-5 border border-dashed border-border',
            )}
          />
        ))}
      </div>
      <p className="mt-1 text-xs text-muted-foreground">{nightsSummary(nights)}</p>
    </div>
  )
}
