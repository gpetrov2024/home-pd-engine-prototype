import type { IsoDate } from '@/contracts/domain'
import { Button } from '@/ui/button'
import { NightStrip } from './NightStrip'
import { ReasonsList, RowClock, type RankedRow } from './row-parts'
import { patientContext } from './rows'
import { RiskLevelStandIn } from './stand-ins'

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
        <li key={row.task.id} className="space-y-4 px-4 py-5 text-sm">
          <div className="flex flex-wrap items-start justify-between gap-x-3 gap-y-2">
            <div className="min-w-0">
              <h2 className="text-base font-medium break-words">
                <span className="mr-2 font-normal text-muted-foreground">{rank}</span>
                {row.patient.name}
              </h2>
              <p className="mt-0.5 text-[13px] text-muted-foreground">
                {patientContext(row, today)}
              </p>
            </div>
            <RiskLevelStandIn level={row.score.level} />
          </div>

          <section aria-label="Why it was flagged">
            <ReasonsList row={row} />
          </section>

          <div>
            <p className="mb-1.5 text-[13px] text-muted-foreground">Last 14 nights</p>
            <NightStrip nights={row.nights} />
          </div>

          <div>
            <p className="text-[13px] text-muted-foreground">Suggested next step</p>
            <p>{row.task.suggestedNextStep.text}</p>
          </div>

          <div>
            <p className="text-[13px] text-muted-foreground">5-day clock</p>
            <RowClock row={row} today={today} />
          </div>

          {/* TODO(#33): go to this patient's task. */}
          <Button variant="outline" className="min-h-11 w-full">
            Open task<span className="sr-only"> for {row.patient.name}</span>
          </Button>
        </li>
      ))}
    </ol>
  )
}
