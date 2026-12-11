import type { Treatment } from '@/contracts/domain'
import { useT } from '@/app/language'
import { cn } from '@/lib/utils'

const SIZE = 120
const STROKE = 10
const R = (SIZE - STROKE) / 2
const CIRCUMFERENCE = 2 * Math.PI * R
/** The surface-colored gap between nights, in px along the ring. */
const GAP = 4

/**
 * The week at a glance (owner: Dylan): one segment per night, oldest first,
 * clockwise from the top. Full nights are forest, nights that ended early
 * a lighter sage, skipped nights only the track. The centre counts the full nights, the one
 * big number on the screen. Decorative to a screen reader: the status heading
 * beside it says the same thing in words.
 */
export function WeekRing({ nights, className }: { nights: Treatment[]; className?: string }) {
  const t = useT()
  const full = nights.filter((n) => n.status === 'complete').length
  const slot = CIRCUMFERENCE / nights.length
  const arc = Math.max(0, slot - GAP)

  return (
    <div
      aria-hidden="true"
      className={cn('relative grid size-28 shrink-0 place-items-center', className)}
    >
      <svg viewBox={`0 0 ${SIZE} ${SIZE}`} className="absolute inset-0 size-full -rotate-90">
        {nights.map((night, i) => (
          <circle
            key={night.id}
            cx={SIZE / 2}
            cy={SIZE / 2}
            r={R}
            fill="none"
            strokeWidth={STROKE}
            strokeDasharray={`${arc} ${CIRCUMFERENCE - arc}`}
            strokeDashoffset={-(i * slot + GAP / 2)}
            className={cn(
              night.status === 'complete'
                ? 'stroke-chart-series'
                : night.status === 'short'
                  ? 'stroke-chart-range'
                  : 'stroke-border',
            )}
          />
        ))}
      </svg>
      {/* Optical centre: the number's empty cap space makes the pair look low, so lift it 2px. */}
      <span className="flex -translate-y-0.5 flex-col items-center">
        <span className="text-display leading-none font-semibold text-foreground">{full}</span>
        <span className="mt-1 max-w-20 text-center text-sm leading-tight text-muted-foreground">
          {t(`of ${nights.length} full`, `de ${nights.length} completas`)}
        </span>
      </span>
    </div>
  )
}
