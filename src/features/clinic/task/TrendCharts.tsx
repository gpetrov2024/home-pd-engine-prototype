import { useState, type CSSProperties, type ReactNode } from 'react'
import type { IsoDate, Prescription, Treatment } from '@/contracts/domain'
import { cn } from '@/lib/utils'
import { ChartPlot, ChartTooltip, SeriesSwatch } from '@/ui/chart-tooltip'
import {
  axisTicks,
  fluidCaption,
  fluidSentence,
  formatMl,
  formatNightDate,
  hoursCaption,
  hoursSentence,
  toHours,
  trendWindow,
  type TrendWindow,
} from './trend'

/**
 * The last 4 weeks as two small stacked charts that share one night axis
 * (owner: Theo): hours treated, then fluid removed. Each has a dashed line at
 * the prescription and a band over the patient's baseline, so the nurse can
 * see why the engine flagged them. Short and skipped nights are counted in
 * the captions, so the difference never rests on color alone. Screen readers
 * get one sentence per night instead of the drawing. Pointing at a night, or
 * the arrow keys, shows its hours and fluid in a tooltip, with the night
 * highlighted on both charts.
 */
export function TrendCharts({
  nights,
  prescription,
  baselineFrom,
  asOf,
  flagged,
}: {
  nights: Treatment[]
  prescription: Prescription
  baselineFrom: IsoDate | null
  /** The last of the 7 nights compared with the baseline: the flag's night, or the latest score. */
  asOf: IsoDate
  /** True when `asOf` is the night the flag was raised. Marks it on the charts. */
  flagged: boolean
}) {
  const [cursor, setCursor] = useState<{ index: number; chart: ChartId } | null>(null)
  if (nights.length === 0) {
    return <p className="text-sm text-muted-foreground">No treatment data yet</p>
  }
  const window = trendWindow(nights, baselineFrom, asOf, flagged)
  const inBaseline = (i: number) =>
    window.baselineStart !== null &&
    i >= window.baselineStart &&
    i < window.baselineStart + window.baselineCount
  const note = (i: number) => (i === window.flagIndex ? ' Flag raised.' : '')

  const hoursAxis = axisTicks(
    Math.max(prescription.plannedMinutes, ...nights.map((n) => n.actualMinutes)),
    120,
  )
  const fluidAxis = axisTicks(Math.max(prescription.targetUfMl, ...nights.map((n) => n.ufMl)), 500)

  const tooltip = (i: number) => {
    const night = nights[i]
    if (!night) return null
    const skipped = night.status === 'skipped'
    return (
      <ChartTooltip
        title={formatTooltipDate(night.date)}
        rows={[
          {
            label: STATUS_LABEL[night.status],
            value: skipped
              ? 'No treatment'
              : `${toHours(night.actualMinutes)} of ${toHours(night.plannedMinutes)} h`,
            swatch: <SeriesSwatch status={night.status} />,
          },
          {
            label: 'Fluid removed',
            value: skipped
              ? 'None'
              : `${formatMl(night.ufMl)} of ${formatMl(prescription.targetUfMl)}`,
          },
        ]}
        note={
          i === window.flagIndex
            ? 'Flag raised on this night'
            : inBaseline(i)
              ? 'Baseline night'
              : window.recent.some((n) => n.id === night.id)
                ? 'One of the 7 nights compared'
                : undefined
        }
      />
    )
  }
  const plot = (chart: ChartId) => ({
    active: cursor?.index ?? null,
    showTooltip: cursor?.chart === chart,
    onActive: (index: number | null) => setCursor(index === null ? null : { index, chart }),
    tooltip,
  })

  return (
    <div className="flex flex-col gap-6">
      <ChartKey />
      <TrendChart
        title="Treatment hours per night"
        lineLabel={`Prescribed ${toHours(prescription.plannedMinutes)} h`}
        caption={hoursCaption(window)}
        nights={nights}
        window={window}
        max={hoursAxis.max}
        ticks={hoursAxis.ticks}
        tickLabel={(t) => `${t / 60}h`}
        target={prescription.plannedMinutes}
        value={(n) => n.actualMinutes}
        sentence={(n, i) => hoursSentence(n, inBaseline(i)) + note(i)}
        {...plot('hours')}
      />
      <TrendChart
        title="Fluid removed per night"
        lineLabel={`Target ${formatMl(prescription.targetUfMl)}`}
        caption={fluidCaption(window)}
        nights={nights}
        window={window}
        max={fluidAxis.max}
        ticks={fluidAxis.ticks}
        tickLabel={(t) => (t === 0 ? '0' : `${t / 1000}L`)}
        target={prescription.targetUfMl}
        value={(n) => n.ufMl}
        sentence={(n, i) => fluidSentence(n, prescription.targetUfMl, inBaseline(i)) + note(i)}
        {...plot('fluid')}
      />
      <p className="text-meta text-muted-foreground">Data from Sharesource (simulated).</p>
    </div>
  )
}

type ChartId = 'hours' | 'fluid'

const STATUS_LABEL: Record<Treatment['status'], string> = {
  complete: 'Full time',
  short: 'Ended early',
  skipped: 'Skipped',
}

const TOOLTIP_DATE = new Intl.DateTimeFormat('en-US', {
  weekday: 'short',
  month: 'short',
  day: 'numeric',
  timeZone: 'UTC',
})
/** "Thu, Feb 26". */
const formatTooltipDate = (day: IsoDate) => TOOLTIP_DATE.format(new Date(day))

function TrendChart({
  title,
  lineLabel,
  caption,
  nights,
  window,
  max,
  ticks,
  tickLabel,
  target,
  value,
  sentence,
  active,
  showTooltip,
  onActive,
  tooltip,
}: {
  title: string
  /** What the dashed line is, e.g. "Prescribed 9 h". */
  lineLabel: string
  caption: string
  nights: Treatment[]
  window: TrendWindow
  max: number
  ticks: number[]
  tickLabel: (tick: number) => string
  target: number
  value: (night: Treatment) => number
  sentence: (night: Treatment, index: number) => string
  active: number | null
  showTooltip: boolean
  onActive: (index: number | null) => void
  tooltip: (index: number) => ReactNode
}) {
  const at = (v: number) => `${(v / max) * 100}%`
  // One slot per night, the same in both charts, so a night lines up across them.
  const columns: CSSProperties = {
    gridTemplateColumns: `repeat(${nights.length}, minmax(0, 1fr))`,
  }
  const band =
    window.baselineStart === null
      ? null
      : {
          left: `${(window.baselineStart / nights.length) * 100}%`,
          width: `${(window.baselineCount / nights.length) * 100}%`,
        }
  // The flag's night ends the 7 nights compared, so the line sits on its right edge.
  const flagAt = window.flagIndex === null ? null : ((window.flagIndex + 1) / nights.length) * 100
  const first = nights[0]
  const middle = nights[Math.floor((nights.length - 1) / 2)]
  const last = nights.at(-1)

  return (
    <figure className="min-w-0">
      <div className="mb-2 flex flex-wrap items-baseline justify-between gap-x-4">
        <h4 className="text-sm font-semibold">{title}</h4>
        <p className="flex items-center gap-1.5 text-meta text-muted-foreground">
          <span aria-hidden="true" className="w-4 border-t-2 border-dashed border-foreground/70" />
          {lineLabel}
        </p>
      </div>

      <ol className="sr-only" aria-label={`${title}, each night`}>
        {nights.map((night, i) => (
          <li key={night.id}>{sentence(night, i)}</li>
        ))}
      </ol>

      <div className="grid grid-cols-[2rem_minmax(0,1fr)] gap-x-2">
        {/* The band's label sits above the plot, so tall columns never cover it. */}
        <span />
        <div aria-hidden="true" className="relative h-5">
          {band && (
            <span
              className="absolute bottom-0 border-l-2 border-input pl-1 text-meta whitespace-nowrap text-muted-foreground"
              style={{ left: band.left }}
            >
              Baseline
            </span>
          )}
          {flagAt !== null && (
            <span
              className={cn(
                'absolute bottom-0 text-meta font-medium whitespace-nowrap text-foreground',
                // Near the right edge the label ends at the line, so it never spills out.
                flagAt > 70 ? '-translate-x-full border-r-2 pr-1' : 'border-l-2 pl-1',
                'border-foreground',
              )}
              style={{ left: `${flagAt}%` }}
            >
              Flagged
            </span>
          )}
        </div>
        {/* Y axis and plot share one height, so ticks and gridlines line up. */}
        <div aria-hidden="true" className="relative h-28">
          {ticks.map((t) => (
            <span
              key={t}
              className="absolute right-0 translate-y-1/2 text-meta text-muted-foreground tabular-nums"
              style={{ bottom: at(t) }}
            >
              {tickLabel(t)}
            </span>
          ))}
        </div>
        <ChartPlot
          className="h-28"
          count={nights.length}
          active={active}
          onActive={onActive}
          showTooltip={showTooltip}
          label={title}
          describe={(i) => {
            const night = nights[i]
            return night ? sentence(night, i) : ''
          }}
          tooltip={tooltip}
        >
          {band && <div className="absolute inset-y-0 bg-chart-range/70" style={band} />}
          {ticks.map((t) => (
            <div
              key={t}
              className={cn('absolute inset-x-0 h-px', t === 0 ? 'bg-input' : 'bg-border')}
              style={{ bottom: at(t) }}
            />
          ))}
          {/* The prescription, the line each night is read against. */}
          <div
            className="absolute inset-x-0 border-t-2 border-dashed border-foreground/70"
            style={{ bottom: at(target) }}
          />
          {flagAt !== null && (
            <div
              className="absolute inset-y-0 border-l-2 border-foreground"
              style={{ left: `calc(${flagAt}% - 1px)` }}
            />
          )}
          <div className="absolute inset-0 grid" style={columns}>
            {nights.map((night) => (
              <Column key={night.id} night={night} height={at(value(night))} />
            ))}
          </div>
        </ChartPlot>

        <span />
        {first && middle && last && (
          <div
            aria-hidden="true"
            className="flex justify-between pt-1 text-meta text-muted-foreground"
          >
            <span>{formatNightDate(first.date)}</span>
            {nights.length > 2 && <span>{formatNightDate(middle.date)}</span>}
            {nights.length > 1 && <span>{formatNightDate(last.date)}</span>}
          </div>
        )}
      </div>

      <figcaption className="mt-2 text-sm">{caption}</figcaption>
    </figure>
  )
}

function Column({ night, height }: { night: Treatment; height: string }) {
  if (night.status === 'skipped') {
    // A skipped night keeps its slot, with a stub on the baseline.
    return (
      <div className="flex min-w-0 items-end justify-center px-px">
        <span className="h-1 w-full max-w-3 rounded-[2px] bg-input" />
      </div>
    )
  }
  return (
    <div className="flex min-w-0 items-end justify-center px-px">
      <span
        className={cn(
          'w-full max-w-6 rounded-t-[4px]',
          night.status === 'complete'
            ? 'bg-chart-series'
            : 'border-2 border-b-0 border-chart-series bg-chart-range',
        )}
        style={{ height }}
      />
    </div>
  )
}

function ChartKey() {
  const items: { swatch: ReactNode; label: string }[] = [
    { swatch: <span className="size-2.5 rounded-[2px] bg-chart-series" />, label: 'Full time' },
    {
      swatch: (
        <span className="size-2.5 rounded-[2px] border-2 border-chart-series bg-chart-range" />
      ),
      label: 'Ended early',
    },
    { swatch: <span className="h-1 w-2.5 rounded-[2px] bg-input" />, label: 'Skipped' },
  ]
  return (
    <ul
      aria-hidden="true"
      className="flex flex-wrap gap-x-4 gap-y-1 text-meta text-muted-foreground"
    >
      {items.map(({ swatch, label }) => (
        <li key={label} className="flex items-center gap-1.5">
          {swatch}
          {label}
        </li>
      ))}
    </ul>
  )
}
