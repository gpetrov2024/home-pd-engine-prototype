import { useState } from 'react'
import { ChevronsRight, CircleCheck } from 'lucide-react'
import { Button } from '@/ui/button'
import { RiskCards } from './RiskCards'
import { RiskListFilters } from './RiskListFilters'
import { RiskTable } from './RiskTable'
import type { RankedRow } from './row-parts'
import { FILTER_LABEL, matchesFilter, rankRows, type RiskListFilter } from './rows'
import { SAMPLE_NOT_FLAGGED, SAMPLE_ROWS, SAMPLE_TODAY } from './sample-rows'

/**
 * Today's risk list (J1-B1-a ranked list with top reasons, J1-B1-b filters).
 * Owner: Theo. Built from the v2 hero screen in Figma and its "Screen sizes" note.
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
  const shown: RankedRow[] = rows
    .map((row, i) => ({ row, rank: i + 1 }))
    .filter(({ row }) => matchesFilter(row, filter, today))
  const emptyMessage = `No flagged patients match "${FILTER_LABEL[filter]}" today.`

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
          // TODO(#33): go to this patient's task. Full width on phones, per the Figma note.
          <Button className="min-h-11 w-full rounded-full px-5 text-[15px] font-bold md:w-auto">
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

      <div className="relative mt-4 overflow-hidden rounded-lg border">
        {/* Phones get cards, wider screens get the table. Only one is ever shown. */}
        <div className="md:hidden">
          <RiskCards shown={shown} today={today} emptyMessage={emptyMessage} />
        </div>
        <div className="relative hidden overflow-x-auto md:block">
          <RiskTable shown={shown} today={today} emptyMessage={emptyMessage} />
        </div>

        <div className="flex flex-col gap-x-10 gap-y-2 border-t px-4 py-5 text-sm md:flex-row md:flex-wrap md:items-center">
          <p className="flex items-start gap-2">
            <CircleCheck aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-risk-ok" />
            {SAMPLE_NOT_FLAGGED.count} patients are on track today and not flagged, including{' '}
            {SAMPLE_NOT_FLAGGED.example}
          </p>
          {/* TODO: go to the full patient list once it exists (J1-B1-c). */}
          <button
            type="button"
            className="min-h-11 self-start text-[15px] font-bold text-primary underline-offset-4 hover:underline md:self-auto"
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
