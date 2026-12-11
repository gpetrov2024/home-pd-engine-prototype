import { useState } from 'react'
import { useLanguage, useT, type Translate } from '@/app/language'
import type { Treatment } from '@/contracts/domain'
import { cn } from '@/lib/utils'
import { ChartPlot, ChartTooltip, SeriesSwatch } from '@/ui/chart-tooltip'
import {
  chartScale,
  formatDuration,
  formatDurationCompact,
  formatLongDay,
  formatShortDay,
  nightDescription,
  nightLabel,
} from './content'

/**
 * Treatment time per night, in hours, against the prescribed time (owner: Dylan).
 * One series, so no legend box: the title names it, and the key names the two colors.
 * Full nights are solid forest, nights that ended early are an outlined sage bar
 * with "Early" under them (never amber: this is her own data, not a risk level), and a skipped night keeps its slot with "Skipped". A screen reader
 * hears one sentence per night instead of the drawing. Tapping a night, pointing
 * at it or using the arrow keys shows its time in a tooltip.
 */
export function NightsChart({ nights }: { nights: Treatment[] }) {
  const { max, ticks, target } = chartScale(nights)
  const at = (minutes: number) => `${(minutes / max) * 100}%`
  const [active, setActive] = useState<number | null>(null)
  const t = useT()
  const lang = useLanguage()

  const tooltip = (i: number) => {
    const night = nights[i]
    if (!night) return null
    return (
      <ChartTooltip
        title={formatLongDay(night.date, lang)}
        rows={[
          {
            label: TOOLTIP_STATUS[night.status](t),
            value:
              night.status === 'skipped'
                ? t('No treatment', 'Sin tratamiento')
                : t(
                    `${formatDuration(night.actualMinutes)} of ${formatDuration(night.plannedMinutes)}`,
                    `${formatDuration(night.actualMinutes)} de ${formatDuration(night.plannedMinutes)}`,
                  ),
            swatch: <SeriesSwatch status={night.status} />,
          },
        ]}
      />
    )
  }

  return (
    <div className="flex flex-col gap-3">
      <ChartKey targetMinutes={target} />
      <ol className="sr-only">
        {nights.map((night) => (
          <li key={night.id}>{nightDescription(night, lang)}</li>
        ))}
      </ol>

      <div className="grid grid-cols-[2rem_minmax(0,1fr)] gap-x-2">
        {/* Y axis and plot share one height, so ticks and gridlines line up. */}
        <div aria-hidden="true" className="relative h-44">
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
        <ChartPlot
          className="h-44"
          count={nights.length}
          active={active}
          onActive={setActive}
          label={t('Hours of treatment each night', 'Horas de tratamiento cada noche')}
          describe={(i) => {
            const night = nights[i]
            return night ? nightDescription(night, lang) : ''
          }}
          tooltip={tooltip}
        >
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
          {/* A container, so each bar's label can shorten when the columns get narrow. */}
          <ol className="@container absolute inset-0 grid grid-cols-7">
            {nights.map((night) => (
              <Column key={night.id} night={night} height={at(night.actualMinutes)} />
            ))}
          </ol>
        </ChartPlot>

        <span />
        <ol aria-hidden="true" className="grid grid-cols-7 pt-2">
          {nights.map((night) => (
            <li key={night.id} className="flex min-w-0 flex-col items-center gap-0.5 text-center">
              <span className="text-sm text-muted-foreground">
                {formatShortDay(night.date, lang)}
              </span>
              <span className="min-h-5 text-sm font-medium break-words text-muted-foreground">
                {nightLabel(night, lang)}
              </span>
            </li>
          ))}
        </ol>
      </div>
    </div>
  )
}

const TOOLTIP_STATUS: Record<Treatment['status'], (t: Translate) => string> = {
  complete: (t) => t('Full treatment', 'Tratamiento completo'),
  short: (t) => t('Ended early', 'Terminó antes'),
  skipped: (t) => t('Skipped', 'Omitido'),
}

function Column({ night, height }: { night: Treatment; height: string }) {
  const full = night.status === 'complete'
  const skipped = night.status === 'skipped'
  return (
    <li className="relative flex min-w-0 flex-col items-center justify-end">
      {/* Only nights that fell short carry a value: full nights sit on the line. */}
      {!full && !skipped && (
        // One line at meta size: stacked, the two parts reached the prescribed-time line.
        // Under about 35px a column (a 320px phone), "6h 20m" ran into the next bar, so it
        // shortens to "6h20". The screen reader list and the tooltip keep the full time.
        <span className="mb-1 text-meta font-medium whitespace-nowrap text-foreground tabular-nums">
          <span className="@max-[15.5rem]:hidden">{formatDuration(night.actualMinutes)}</span>
          <span className="hidden @max-[15.5rem]:inline">
            {formatDurationCompact(night.actualMinutes)}
          </span>
        </span>
      )}
      {skipped ? (
        <span className="h-1 w-3 rounded-full bg-input" />
      ) : (
        <span
          className={cn(
            'w-full max-w-6 rounded-t-[4px]',
            full ? 'bg-chart-series' : 'border-2 border-b-0 border-chart-series bg-chart-range',
          )}
          style={{ height }}
        />
      )}
    </li>
  )
}

function ChartKey({ targetMinutes }: { targetMinutes: number }) {
  const t = useT()
  return (
    <ul aria-hidden="true" className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted-foreground">
      <li className="flex items-center gap-1.5">
        <span className="size-2.5 rounded-[2px] bg-chart-series" />
        {t('Full time', 'Tiempo completo')}
      </li>
      <li className="flex items-center gap-1.5">
        <span className="size-2.5 rounded-[2px] border-2 border-chart-series bg-chart-range" />
        {t('Ended early', 'Terminó antes')}
      </li>
      <li className="flex items-center gap-1.5">
        <span className="w-4 border-t-2 border-dashed border-foreground/70" />
        {t('Prescribed', 'Recetado')} {formatDuration(targetMinutes)}
      </li>
    </ul>
  )
}
