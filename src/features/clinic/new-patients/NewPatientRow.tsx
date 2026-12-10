import { Link } from '@tanstack/react-router'
import { Flag } from 'lucide-react'
import { Button } from '@/ui/button'
import { RiskBadge } from '@/ui/risk-badge'
import type { NewPatientRow as Row } from './load'
import { dayText, earlyFlagLabel, statusText } from './text'

/**
 * One new patient. The day count, risk and reasons sit together in one row
 * (Law of Proximity), and an early flag is words and an icon, not just a color.
 */
export function NewPatientItem({ row }: { row: Row }) {
  const status = statusText(row)
  const [main, ...also] = row.reasons
  return (
    <li className="grid gap-x-6 gap-y-3 px-4 py-4 lg:grid-cols-[14rem_minmax(0,1fr)_13rem] lg:items-start">
      <div className="min-w-0">
        <h3 className="text-card-title font-semibold break-words">{row.name}</h3>
        <p className="mt-1 text-sm tabular-nums">{dayText(row.day)}</p>
        <div
          aria-hidden="true"
          className="mt-1.5 h-1.5 w-full max-w-48 rounded-[2px] bg-chart-range"
        >
          <div
            className="h-full rounded-[2px] bg-chart-series"
            style={{ width: `${Math.min(100, Math.max(2, (row.day / 90) * 100))}%` }}
          />
        </div>
      </div>

      <div className="min-w-0">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
          {row.level && <RiskBadge level={row.level} />}
          {row.earlyFlag && (
            <p className="flex items-center gap-1.5 text-sm font-medium">
              <Flag
                aria-hidden="true"
                strokeWidth={1.75}
                className="size-4 shrink-0 text-risk-high"
              />
              {earlyFlagLabel(row.onlyTighterThresholds)}
            </p>
          )}
        </div>
        {status ? (
          <p className="mt-2 text-sm text-muted-foreground">{status}</p>
        ) : (
          <div className="mt-2">
            <p className="text-sm font-medium break-words">{main}</p>
            {also.length > 0 && (
              <p className="text-meta text-muted-foreground break-words">
                Also: {also.map((r) => r.charAt(0).toLowerCase() + r.slice(1)).join(', ')}
              </p>
            )}
          </div>
        )}
      </div>

      {row.earlyFlag && (
        <Button
          variant="secondary"
          asChild
          className="max-w-full self-start text-center whitespace-normal lg:justify-self-end"
        >
          <Link to="/clinic/risk-list" search={{ patient: row.id }}>
            Open {row.name}
          </Link>
        </Button>
      )}
    </li>
  )
}
