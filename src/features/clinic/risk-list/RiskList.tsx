import { getRouteApi } from '@tanstack/react-router'
import { CircleCheck } from 'lucide-react'
import { Button } from '@/ui/button'
import { RiskCards } from './RiskCards'
import { RiskListFilters } from './RiskListFilters'
import { RiskTable } from './RiskTable'
import type { RankedRow } from './row-parts'
import { FILTER_LABEL, matchesFilter, rankRows, type RiskListFilter } from './rows'
import { SAMPLE_FLAG_LIMIT, SAMPLE_NOT_FLAGGED, SAMPLE_ROWS, SAMPLE_TODAY } from './sample-rows'
import { CallCount, EscalationBanners, formatDay } from './header-parts'

/**
 * Today's calls (J1-B1-a ranked list with top reasons, J1-B1-b filters).
 * Owner: Theo. Built from the revised v3 hero screen in Figma and its "Screen sizes" note.
 *
 * Waiting on:
 * - #28 mock data services: replace SAMPLE_ROWS and SAMPLE_TODAY with a query.
 * - #33 task view: wire each row and "Start with ..." to the task screen.
 * - Full patient view (J1-B1-c): wire "See all patients".
 */

const route = getRouteApi('/clinic/risk-list')

export function RiskList() {
  const today = SAMPLE_TODAY
  const { filter = 'all' } = route.useSearch()
  const navigate = route.useNavigate()
  const setFilter = (next: RiskListFilter) =>
    void navigate({ search: next === 'all' ? {} : { filter: next }, replace: true })
  const rows = rankRows(SAMPLE_ROWS, today)
  const counts: Record<RiskListFilter, number> = {
    all: rows.length,
    new: rows.filter((row) => matchesFilter(row, 'new', today)).length,
    overdue: rows.filter((row) => matchesFilter(row, 'overdue', today)).length,
  }
  // Keep each patient's overall rank, so "#" means the same thing under every filter.
  const shown: RankedRow[] = rows
    .map((row, i) => ({ row, rank: i + 1 }))
    .filter(({ row }) => matchesFilter(row, filter, today))
  const emptyMessage = `No flagged patients match “${FILTER_LABEL[filter]}” today`

  return (
    <section className="mx-auto max-w-344 px-4 py-6 md:px-8">
      <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div>
          <h1 className="text-title font-semibold text-balance">Today’s calls</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {formatDay(today)}. Ranked by risk, then by days left on the 5-day clock
          </p>
          {/* TODO: this moves to the shared top bar once Grace's v3 layout has it. */}
          <p className="mt-1 text-meta text-muted-foreground">
            Updated 6:00 am from Sharesource (simulated)
          </p>
        </div>
        <CallCount rows={rows} flagLimit={SAMPLE_FLAG_LIMIT} />
      </div>
      <EscalationBanners rows={rows} />

      <div className="mt-6 flex flex-wrap items-center justify-between gap-x-6 gap-y-2">
        <RiskListFilters value={filter} counts={counts} onChange={setFilter} />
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

        <div className="flex flex-col gap-x-8 gap-y-2 border-t px-4 py-4 text-sm md:flex-row md:flex-wrap md:items-center">
          <p className="flex items-start gap-2">
            <CircleCheck
              aria-hidden="true"
              strokeWidth={1.75}
              className="mt-0.5 size-4 shrink-0 text-risk-ok"
            />
            {SAMPLE_NOT_FLAGGED.count} patients are on track today and not flagged, including{' '}
            {SAMPLE_NOT_FLAGGED.example}
          </p>
          {/* TODO(J1-B1-c): make this a link to the full patient list once it exists. */}
          <Button variant="quiet" className="self-start md:self-auto">
            See all {SAMPLE_NOT_FLAGGED.total} patients
          </Button>
        </div>
      </div>

      <p className="mt-6 text-meta text-muted-foreground">
        Risk comes from remote monitoring data (simulated). Every next step is a suggestion. The
        care team decides.
      </p>
    </section>
  )
}
