import { useRef, useState, type KeyboardEvent, type PointerEvent, type ReactNode } from 'react'
import { useT } from '@/app/language'
import { cn } from '@/lib/utils'

/**
 * CHART PLOT WITH A TOOLTIP (owner: Grace, platform)
 *
 * Wraps the plot area of a column chart with one column per item (a night, a
 * day). Pointing at a column, tapping it, or focusing the chart and using the
 * arrow keys highlights that column and shows a tooltip with its values, like
 * an analytics tool. WCAG 2.2 AA (1.4.13): the tooltip stays while the pointer
 * is over it, Escape hides it, and keyboard moves are read out from `describe`.
 *
 * The chart is one tab stop, not one per column. Charts that share an axis
 * pass the same `active` index so the highlight lines up across them, and
 * `showTooltip` only on the chart being used.
 */
export function ChartPlot({
  count,
  active,
  onActive,
  showTooltip = true,
  label,
  describe,
  tooltip,
  className,
  children,
}: {
  /** Columns in the plot, left to right. */
  count: number
  /** The highlighted column, or null for none. */
  active: number | null
  onActive: (index: number | null) => void
  showTooltip?: boolean
  /** Names the chart and how to use it, for screen readers. */
  label: string
  /** One sentence for a column, read out when the keyboard moves to it. */
  describe: (index: number) => string
  /** The tooltip's content for a column, usually a `ChartTooltip`. */
  tooltip: (index: number) => ReactNode
  /** Size of the plot, e.g. "h-28". */
  className?: string
  /** The drawing: gridlines, bars, lines. Positioned against this box. */
  children: ReactNode
}) {
  const plotRef = useRef<HTMLDivElement>(null)
  const tipRef = useRef<HTMLDivElement>(null)
  const t = useT()
  const [spoken, setSpoken] = useState('')

  const indexAt = (clientX: number) => {
    const rect = plotRef.current?.getBoundingClientRect()
    if (!rect || rect.width === 0) return null
    const i = Math.floor(((clientX - rect.left) / rect.width) * count)
    return Math.max(0, Math.min(count - 1, i))
  }

  const onPointer = (e: PointerEvent<HTMLDivElement>) => {
    // Over the tooltip itself: keep it where it is, so it can be read.
    if (tipRef.current?.contains(e.target as Node)) return
    const i = indexAt(e.clientX)
    if (i !== active) onActive(i)
  }

  const moveTo = (i: number) => {
    const next = Math.max(0, Math.min(count - 1, i))
    onActive(next)
    setSpoken(describe(next))
  }

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    const from = active ?? count - 1
    const moves: Record<string, number> = {
      ArrowLeft: from - 1,
      ArrowRight: from + 1,
      Home: 0,
      End: count - 1,
    }
    if (e.key in moves) {
      e.preventDefault()
      moveTo(moves[e.key] ?? from)
    } else if (e.key === 'Escape' && active !== null) {
      e.preventDefault()
      onActive(null)
      setSpoken('')
    }
  }

  const slot = (i: number) => `${(i / count) * 100}%`
  const center = active === null ? 0 : (active + 0.5) / count
  // Near the edges the tooltip lines up with its column instead of centering,
  // so it never spills out of the card.
  const align = center < 0.25 ? 'start' : center > 0.75 ? 'end' : 'center'

  return (
    <div
      ref={plotRef}
      tabIndex={0}
      role="group"
      aria-roledescription={t('chart', 'gráfico')}
      aria-label={`${label}. ${t('Use the left and right arrow keys to read each column.', 'Use las flechas izquierda y derecha para leer cada columna.')}`}
      onPointerMove={(e) => e.pointerType === 'mouse' && onPointer(e)}
      onPointerDown={onPointer}
      onPointerLeave={(e) => e.pointerType === 'mouse' && onActive(null)}
      onFocus={(e) => {
        // Keyboard focus starts on the latest column; a click already chose one.
        if (active === null && e.target.matches(':focus-visible')) moveTo(count - 1)
      }}
      onBlur={() => {
        onActive(null)
        setSpoken('')
      }}
      onKeyDown={onKeyDown}
      className={cn(
        'relative cursor-crosshair touch-pan-y rounded-[2px] outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-4 focus-visible:ring-offset-card',
        className,
      )}
    >
      <div aria-hidden="true" className="absolute inset-0">
        {active !== null && (
          <div
            className="absolute inset-y-0 rounded-[2px] bg-foreground/[0.07]"
            style={{ left: slot(active), width: slot(1) }}
          />
        )}
        {children}
      </div>

      {active !== null && showTooltip && (
        <div
          ref={tipRef}
          aria-hidden="true"
          className={cn(
            'absolute bottom-[calc(100%+0.5rem)] z-20 w-max max-w-[min(16rem,80vw)]',
            align === 'center' && '-translate-x-1/2',
          )}
          style={
            align === 'start'
              ? { left: slot(active) }
              : align === 'end'
                ? { right: `${100 - ((active + 1) / count) * 100}%` }
                : { left: `${center * 100}%` }
          }
        >
          {tooltip(active)}
        </div>
      )}

      <p className="sr-only" aria-live="polite">
        {spoken}
      </p>
    </div>
  )
}

export interface ChartTooltipRow {
  label: string
  value: string
  /** A key swatch matching the mark in the chart. */
  swatch?: ReactNode
}

/** The tooltip card: a title (the column's date), label and value rows, an optional note. */
export function ChartTooltip({
  title,
  rows,
  note,
}: {
  title: string
  rows: ChartTooltipRow[]
  note?: string
}) {
  return (
    <div className="flex flex-col gap-1.5 rounded-lg border border-border bg-popover px-3 py-2 text-popover-foreground shadow-overlay">
      <p className="text-sm font-semibold">{title}</p>
      <dl className="flex flex-col gap-1">
        {rows.map((row) => (
          <div key={row.label} className="flex items-center justify-between gap-4 text-sm">
            <dt className="flex items-center gap-1.5 text-muted-foreground">
              {row.swatch}
              {row.label}
            </dt>
            <dd className="font-medium tabular-nums">{row.value}</dd>
          </div>
        ))}
      </dl>
      {note && (
        <p className="border-t border-border pt-1.5 text-meta text-muted-foreground">{note}</p>
      )}
    </div>
  )
}

/** The key swatches, so a tooltip row matches the mark it describes. */
export function SeriesSwatch({ status }: { status: 'complete' | 'short' | 'skipped' }) {
  if (status === 'skipped') return <span className="h-1 w-2.5 rounded-[2px] bg-input" />
  return (
    <span
      className={cn(
        'size-2.5 shrink-0 rounded-[2px]',
        status === 'complete' ? 'bg-chart-series' : 'border-2 border-chart-series bg-chart-range',
      )}
    />
  )
}
