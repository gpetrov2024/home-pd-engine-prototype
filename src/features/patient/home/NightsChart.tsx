import type { Treatment } from '@/contracts/domain'
import { cn } from '@/lib/utils'
import { chartScale, formatDuration, formatShortDay, nightDescription, nightLabel } from './content'

/**
 * Treatment time per night, in hours, against the prescribed time (owner: Dylan).
 * One series, so no legend box: the title names it, and the key names the two colors.
 * Full nights are the brand color, nights that ended early are amber with "Early"
 * under them, and a skipped night keeps its slot with "Skipped". A screen reader
 * hears one sentence per night instead of the drawing.
 */
export function NightsChart({ nights }: { nights: Treatment[] }) {
  const { max, ticks, target } = chartScale(nights)
  const at = (minutes: number) => `${(minutes / max) * 100}%`

  return (
    <div className="flex flex-col gap-3">
      <ChartKey targetMinutes={target} />
      <ol className="sr-only">
        {nights.map((night) => (
          <li key={night.id}>{nightDescription(night)}</li>
        ))}
      </ol>

      <div aria-hidden="true" className="grid grid-cols-[2rem_minmax(0,1fr)] gap-x-2">
        {/* Y axis and plot share one height, so ticks and gridlines line up. */}
        <div className="relative h-44">
          {ticks.map((t) => (
            <span
              key={t}
              className="absolute right-0 translate-y-1/2 text-sm text-muted-foreground tabular-nums"
              style={{ bottom: at(t) }}
            >
              {t / 60}h
            </span>
          ))}
        </div>
        <div className="relative h-44">
          {ticks.map((t) => (
            <div
              key={t}
              className={cn('absolute inset-x-0 h-px', t === 0 ? 'bg-input' : 'bg-border')}
              style={{ bottom: at(t) }}
            />
          ))}
          {/* The prescribed time, the line each night is read against. */}
          <div
            className="absolute inset-x-0 border-t-2 border-dashed border-foreground/70"
            style={{ bottom: at(target) }}
          />
          <ol className="absolute inset-0 grid grid-cols-7">
            {nights.map((night) => (
              <Column key={night.id} night={night} height={at(night.actualMinutes)} />
            ))}
          </ol>
        </div>

        <span />
        <ol className="grid grid-cols-7 pt-2">
          {nights.map((night) => (
            <li key={night.id} className="flex min-w-0 flex-col items-center gap-0.5 text-center">
              <span className="text-sm text-muted-foreground">{formatShortDay(night.date)}</span>
              <span className="min-h-5 text-sm font-medium break-words text-risk-medium">
                {nightLabel(night)}
              </span>
            </li>
          ))}
        </ol>
      </div>
    </div>
  )
}

function Column({ night, height }: { night: Treatment; height: string }) {
  const full = night.status === 'complete'
  const skipped = night.status === 'skipped'
  return (
    <li className="relative flex min-w-0 flex-col items-center justify-end">
      {/* Only nights that fell short carry a value: full nights sit on the line. */}
      {!full && !skipped && (
        <span className="mb-1 flex flex-col items-center text-sm leading-tight font-medium text-foreground tabular-nums">
          {formatDuration(night.actualMinutes)
            .split(' ')
            .map((part) => (
              <span key={part}>{part}</span>
            ))}
        </span>
      )}
      {skipped ? (
        <span className="h-1 w-3 rounded-full bg-input" />
      ) : (
        <span
          className={cn('w-full max-w-6 rounded-t-[4px]', full ? 'bg-primary' : 'bg-risk-medium')}
          style={{ height }}
        />
      )}
    </li>
  )
}

function ChartKey({ targetMinutes }: { targetMinutes: number }) {
  return (
    <ul aria-hidden="true" className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted-foreground">
      <li className="flex items-center gap-1.5">
        <span className="size-2.5 rounded-[2px] bg-primary" />
        Full time
      </li>
      <li className="flex items-center gap-1.5">
        <span className="size-2.5 rounded-[2px] bg-risk-medium" />
        Ended early
      </li>
      <li className="flex items-center gap-1.5">
        <span className="w-4 border-t-2 border-dashed border-foreground/70" />
        Prescribed {formatDuration(targetMinutes)}
      </li>
    </ul>
  )
}
