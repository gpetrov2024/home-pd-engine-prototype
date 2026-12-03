import { RiskBadge } from '@/ui/risk-badge'
import type { IsoDate } from '@/contracts/domain'
import { Button } from '@/ui/button'
import { NightStrip } from './NightStrip'
import { ReasonsList, RowClock, type RankedRow } from './row-parts'
import { patientContext } from './rows'

/**
 * The risk list as one card per patient, for phones (narrower than 768px).
 * Same ranked order as the table. Top to bottom: rank, name and risk badge,
 * time on PD, why they were flagged, the last 14 nights, the suggested next
 * step, the 5-day clock, then a full-width "Open task" button.
 */
export function RiskCards({
  shown,
  today,
  emptyMessage,
}: {
  shown: RankedRow[]
  today: IsoDate
  emptyMessage: string
}) {
  if (shown.length === 0) {
    return <p className="px-4 py-8 text-center text-sm text-muted-foreground">{emptyMessage}</p>
  }
  return (
    <ol aria-label="Flagged patients, ranked by risk" className="divide-y">
      {shown.map(({ row, rank }) => (
        <li key={row.task.id} className="space-y-4 p-4 text-sm">
          <div className="flex flex-wrap items-start justify-between gap-x-3 gap-y-2">
            <div className="min-w-0">
              <h2 className="text-card-title font-semibold break-words">
                <span className="mr-2 font-normal text-muted-foreground">{rank}</span>
                {row.patient.name}
              </h2>
              <p className="mt-1 text-meta text-muted-foreground">{patientContext(row, today)}</p>
            </div>
            <RiskBadge level={row.score.level} />
          </div>

          <div>
            <ReasonsList row={row} />
          </div>

          <div>
            <p className="mb-1 text-meta text-muted-foreground">Last 14 nights</p>
            <NightStrip nights={row.nights} />
          </div>

          <div>
            <p className="text-meta text-muted-foreground">Suggested next step</p>
            <p>{row.task.suggestedNextStep.text}</p>
          </div>

          <div>
            <p className="text-meta text-muted-foreground">5-day clock</p>
            <RowClock row={row} today={today} />
          </div>

          {/* TODO(#33): make this a link to this patient's task (it goes somewhere). */}
          <Button variant="secondary" className="w-full">
            Open task<span className="sr-only"> for {row.patient.name}</span>
          </Button>
        </li>
      ))}
    </ol>
  )
}
