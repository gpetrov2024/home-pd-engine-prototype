import { FILTER_LABEL, type RiskListFilter } from './rows'

const FILTERS: RiskListFilter[] = ['all', 'new', 'overdue']

/** Filter tabs above the risk list (J1-B1-b), as in the v2 hero screen. One choice at a time. */
export function RiskListFilters({
  value,
  counts,
  onChange,
}: {
  value: RiskListFilter
  counts: Record<RiskListFilter, number>
  onChange: (filter: RiskListFilter) => void
}) {
  return (
    <fieldset>
      <legend className="sr-only">Show</legend>
      <div className="flex flex-wrap gap-1">
        {FILTERS.map((filter) => (
          <label
            key={filter}
            className="group relative inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-full px-4 font-control text-[0.9375rem] font-bold hover:bg-accent has-checked:bg-selected has-checked:text-selected-foreground has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-ring"
          >
            <input
              type="radio"
              name="risk-list-filter"
              value={filter}
              checked={value === filter}
              onChange={() => onChange(filter)}
              className="sr-only"
            />
            {FILTER_LABEL[filter]}
            <span className="text-sm font-medium text-muted-foreground group-has-checked:text-selected-foreground">
              {counts[filter]}
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  )
}
