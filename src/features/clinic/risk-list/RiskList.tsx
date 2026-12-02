import { useState } from 'react'
import { ChevronRight, ChevronsRight, CircleCheck } from 'lucide-react'
import { Button } from '@/ui/button'
import { NightStrip } from './NightStrip'
import { RiskListFilters } from './RiskListFilters'
import {
  clockState,
  FILTER_LABEL,
  matchesFilter,
  patientContext,
  rankRows,
  type RiskListFilter,
} from './rows'
import { SAMPLE_NOT_FLAGGED, SAMPLE_ROWS, SAMPLE_TODAY } from './sample-rows'
import { RiskLevelStandIn, TaskClockStandIn } from './stand-ins'

/**
 * Today's risk list (J1-B1-a ranked list with top reasons, J1-B1-b filters).
 * Owner: Theo. Built from the v2 hero screen in Figma.
 *
 * Waiting on:
 * - #28 mock data services: replace SAMPLE_ROWS and SAMPLE_TODAY with a query.
 * - #25 shared pieces: replace the two stand-ins with the shared risk badge and 5-day clock.
 * - #33 task view: wire each row and "Start with ..." to the task screen.
 * - Full patient view (J1-B1-c): wire "See all patients".
 */

const DATE_LABEL = new Intl.DateTimeFormat('en-US', {
  weekday: 'short',
  month: 'short',
  day: 'numeric',
  timeZone: 'UTC',
})

const COLUMNS = [
  '#',
  'Patient',
  'Risk',
  'Why it was flagged',
  'Last 14 nights',
  'Suggested next step',
  '5-day clock',
]

export function RiskList() {
  const today = SAMPLE_TODAY
  const [filter, setFilter] = useState<RiskListFilter>('all')
  const rows = rankRows(SAMPLE_ROWS, today)
  const first = rows[0]
  const counts: Record<RiskListFilter, number> = {
    all: rows.length,
    new: rows.filter((row) => matchesFilter(row, 'new', today)).length,
    overdue: rows.filter((row) => matchesFilter(row, 'overdue', today)).length,
  }
  // Keep each patient's overall rank, so "#" means the same thing under every filter.
  const shown = rows
    .map((row, i) => ({ row, rank: i + 1 }))
    .filter(({ row }) => matchesFilter(row, filter, today))

  return (
    <section className="mx-auto max-w-[1440px] px-4 py-6 sm:px-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-[28px] leading-tight font-semibold">Today's risk list</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {DATE_LABEL.format(new Date(today))}. Updated 6:00 am from Sharesource (simulated)
          </p>
          <p className="mt-1">
            {rows.length} patients flagged for you today, out of a limit of 10 per nurse
          </p>
        </div>
        {first && (
          // TODO(#33): go to this patient's task.
          <Button className="min-h-11 rounded-full px-5 text-[15px] font-bold">
            Start with {first.patient.name}
            <ChevronsRight aria-hidden="true" className="size-5" />
          </Button>
        )}
      </div>

      <div className="mt-6 flex flex-wrap items-center justify-between gap-x-6 gap-y-2">
        <RiskListFilters value={filter} counts={counts} onChange={setFilter} />
        <p className="text-xs text-muted-foreground">
          Ranked by risk, then by days left on the 5-day clock
        </p>
      </div>
      <p className="sr-only" aria-live="polite">
        Showing {shown.length} of {rows.length} flagged patients
      </p>

      {/* Phone card layout comes in step 4. Until then the table scrolls inside its own box. */}
      <div className="relative mt-4 overflow-hidden rounded-lg border">
        <div className="relative overflow-x-auto">
          <table className="w-full min-w-[1180px] border-collapse text-left text-sm">
            <caption className="sr-only">
              Flagged patients, ranked by risk, with why each was flagged and the suggested next
              step
            </caption>
            <thead className="border-b bg-muted/50 text-[13px] text-muted-foreground">
              <tr>
                {COLUMNS.map((label) => (
                  <th
                    key={label}
                    scope="col"
                    className={
                      label === '#'
                        ? 'w-12 px-4 py-3 text-right font-medium'
                        : 'px-3 py-3 font-medium'
                    }
                  >
                    {label}
                  </th>
                ))}
                <th scope="col" className="w-14 px-3 py-3">
                  <span className="sr-only">Open</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {shown.length === 0 && (
                <tr>
                  <td
                    colSpan={COLUMNS.length + 1}
                    className="px-3 py-8 text-center text-muted-foreground"
                  >
                    No flagged patients match "{FILTER_LABEL[filter]}" today.
                  </td>
                </tr>
              )}
              {shown.map(({ row, rank }) => {
                const baselineReset =
                  row.prescriptionChangedOn !== undefined &&
                  row.score.baselineFrom === row.prescriptionChangedOn
                return (
                  <tr key={row.task.id} className="border-b align-top">
                    <td className="px-4 py-5 text-right text-muted-foreground">{rank}</td>
                    <th scope="row" className="px-3 py-5 text-left font-normal">
                      <span className="block text-base font-medium">{row.patient.name}</span>
                      <span className="mt-1 block text-[13px] whitespace-nowrap text-muted-foreground">
                        {patientContext(row, today)}
                      </span>
                    </th>
                    <td className="px-3 py-5">
                      <RiskLevelStandIn level={row.score.level} />
                    </td>
                    <td className="px-3 py-5">
                      <ul className="space-y-1.5">
                        {row.score.reasons.slice(0, 3).map((reason) => (
                          <li key={reason.code}>{reason.label}</li>
                        ))}
                        {baselineReset && (
                          // J1-X-b: tells the nurse the baseline moved with the prescription.
                          <li>Compared with the new baseline after that change</li>
                        )}
                      </ul>
                    </td>
                    <td className="px-3 py-5">
                      <NightStrip nights={row.nights} />
                    </td>
                    <td className="px-3 py-5">{row.task.suggestedNextStep.text}</td>
                    <td className="px-3 py-5">
                      <TaskClockStandIn
                        clock={clockState(row, today)}
                        escalated={row.task.status === 'escalated'}
                      />
                    </td>
                    <td className="px-2 py-3 text-right">
                      {/* TODO(#33): go to this patient's task. */}
                      <button
                        type="button"
                        className="inline-flex size-11 items-center justify-center rounded-md text-muted-foreground hover:bg-accent focus-visible:outline-2 focus-visible:outline-ring"
                      >
                        <ChevronRight aria-hidden="true" className="size-5" />
                        <span className="sr-only">Open {row.patient.name}'s task</span>
                      </button>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
        <div className="flex flex-wrap items-center gap-x-10 gap-y-2 px-4 py-5 text-sm">
          <p className="flex items-center gap-2">
            <CircleCheck aria-hidden="true" className="size-4 shrink-0 text-risk-ok" />
            {SAMPLE_NOT_FLAGGED.count} patients are on track today and not flagged, including{' '}
            {SAMPLE_NOT_FLAGGED.example}
          </p>
          {/* TODO: go to the full patient list once it exists (J1-B1-c). */}
          <button
            type="button"
            className="min-h-11 text-[15px] font-bold text-primary underline-offset-4 hover:underline"
          >
            See all {SAMPLE_NOT_FLAGGED.total} patients
          </button>
        </div>
      </div>

      <p className="mt-6 text-xs text-muted-foreground">
        Risk comes from remote monitoring data (simulated). Every next step is a suggestion. The
        care team decides.
      </p>
    </section>
  )
}
