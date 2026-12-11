import { addDays, format, parseISO } from 'date-fns'
import { useLanguage, useT } from '@/app/language'
import type { IsoDate, SupplyForecast } from '@/contracts/domain'
import { cn } from '@/lib/utils'
import { formatMonthDay, formatShortDate, supplyRunway } from './content'

const iso = (today: IsoDate, days: number) => format(addDays(parseISO(today), days), 'yyyy-MM-dd')

/**
 * Supplies as a runway (owner: Dylan): how long what's at home lasts, and where the
 * next delivery lands on the same line. If the delivery comes after the supplies run
 * out, the gap is amber: a warning, not a data series (DESIGN.md §7) and the key says how many days. The drawing is hidden from
 * screen readers; the key (or, when compact, the card's own text) says it in words.
 */
export function SupplyRunway({
  supply,
  today,
  compact = false,
}: {
  supply: SupplyForecast
  today: IsoDate
  /** The home tile: the bar and its two end dates, no key. */
  compact?: boolean
}) {
  const t = useT()
  const lang = useLanguage()
  const r = supplyRunway(supply, today)
  const at = (days: number) => `${(days / r.span) * 100}%`
  const weeks = Array.from({ length: r.span / 7 + 1 }, (_, i) => i * 7)

  return (
    <div className="flex flex-col gap-2">
      <div aria-hidden="true" className="flex flex-col gap-1.5 pt-2">
        <div className="relative h-3">
          <div className="absolute inset-0 rounded-full bg-border" />
          {r.lastsDays > 0 && (
            <div
              className="absolute inset-y-0 left-0 rounded-full bg-chart-series"
              style={{ width: at(Math.min(r.lastsDays, r.span)) }}
            />
          )}
          {r.shortDays > 0 && r.deliveryIn !== null && (
            <div
              className="absolute inset-y-0 rounded-r-full bg-risk-medium"
              style={{
                left: `calc(${at(r.lastsDays)} + 2px)`,
                width: `calc(${at(r.shortDays)} - 2px)`,
              }}
            />
          )}
          {r.deliveryIn !== null && (
            <div
              className="absolute -top-1.5 -bottom-1.5 w-1 -translate-x-1/2 rounded-full bg-foreground ring-2 ring-card"
              style={{ left: at(r.deliveryIn) }}
            />
          )}
        </div>
        {compact ? (
          <div className="flex justify-between text-sm text-muted-foreground tabular-nums">
            <span>{t('Today', 'Hoy')}</span>
            <span>{formatMonthDay(iso(today, r.span), lang)}</span>
          </div>
        ) : (
          <div className="relative h-5 text-sm text-muted-foreground tabular-nums">
            {weeks.map((d) => (
              <span
                key={d}
                className={cn(
                  'absolute top-0 whitespace-nowrap',
                  d === 0 ? 'left-0' : d === r.span ? 'right-0' : '-translate-x-1/2',
                )}
                style={d === 0 || d === r.span ? undefined : { left: at(d) }}
              >
                {d === 0 ? t('Today', 'Hoy') : formatMonthDay(iso(today, d), lang)}
              </span>
            ))}
          </div>
        )}
      </div>

      {!compact && (
        <ul className="flex flex-col gap-1.5 text-base text-foreground">
          <li className="flex items-start gap-2">
            <span
              aria-hidden="true"
              className="mt-1.5 h-3 w-4 shrink-0 rounded-[2px] bg-chart-series"
            />
            <span>
              {r.lastsDays === 0
                ? t('You may be out of supplies now', 'Puede que ya no le queden suministros')
                : t(
                    `Supplies at home last until about ${formatShortDate(r.runsOutOn)}`,
                    `Los suministros en casa le duran hasta el ${formatShortDate(r.runsOutOn, lang).toLowerCase()}, más o menos`,
                  )}
            </span>
          </li>
          <li className="flex items-start gap-2">
            <span aria-hidden="true" className="mt-0.5 flex h-5 w-4 shrink-0 justify-center">
              <span className="w-1 rounded-full bg-foreground" />
            </span>
            <span>
              {supply.nextDeliveryOn
                ? t(
                    `Next delivery ${formatShortDate(supply.nextDeliveryOn)}`,
                    `Próxima entrega: ${formatShortDate(supply.nextDeliveryOn, lang).toLowerCase()}`,
                  )
                : t('No delivery is booked yet', 'Todavía no hay una entrega programada')}
            </span>
          </li>
          {r.shortDays > 0 && (
            <li className="flex items-start gap-2">
              <span
                aria-hidden="true"
                className="mt-1.5 h-3 w-4 shrink-0 rounded-[2px] bg-risk-medium"
              />
              <span>
                {r.shortDays === 1
                  ? t(
                      '1 day without supplies before the delivery comes',
                      '1 día sin suministros antes de que llegue la entrega',
                    )
                  : t(
                      `${r.shortDays} days without supplies before the delivery comes`,
                      `${r.shortDays} días sin suministros antes de que llegue la entrega`,
                    )}
              </span>
            </li>
          )}
        </ul>
      )}
    </div>
  )
}
