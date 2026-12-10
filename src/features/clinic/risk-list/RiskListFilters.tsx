import { LayoutGroup, motion } from 'motion/react'
import { useId } from 'react'
import { springs } from '@/ui/motion-utils'
import { useRubberBand } from '@/ui/use-interaction'
import { FILTER_LABEL, type RiskListFilter } from './rows'

const FILTERS: RiskListFilter[] = ['all', 'new', 'overdue']

/**
 * Filter tabs above the risk list (J1-B1-b), as in the v2 hero screen. One choice at a time.
 * The selected fill is one shared element that slides to the new choice, so the eye
 * follows it instead of re-finding it. On a narrow phone the row scrolls sideways and
 * stretches past its ends (rubber band).
 */
export function RiskListFilters({
  value,
  counts,
  onChange,
}: {
  value: RiskListFilter
  counts: Record<RiskListFilter, number>
  onChange: (filter: RiskListFilter) => void
}) {
  const scroller = useRubberBand<HTMLDivElement>()
  const group = useId()
  return (
    <fieldset>
      <legend className="sr-only">Show</legend>
      <div ref={scroller} className="-mx-2 overflow-x-auto px-2 [scrollbar-width:none]">
        <div className="flex w-max gap-1">
          <LayoutGroup id={group}>
            {FILTERS.map((filter) => {
              const checked = value === filter
              return (
                <label
                  key={filter}
                  className="relative inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-full px-4 font-control text-[0.9375rem] font-bold transition-colors duration-160 ease-brand hover:bg-accent has-checked:text-selected-foreground has-checked:hover:bg-transparent has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-ring"
                >
                  {checked && (
                    <motion.span
                      layoutId="risk-filter-indicator"
                      aria-hidden="true"
                      className="absolute inset-0 rounded-full bg-selected"
                      transition={springs.snappy}
                    />
                  )}
                  <input
                    type="radio"
                    name="risk-list-filter"
                    value={filter}
                    checked={checked}
                    onChange={() => onChange(filter)}
                    className="sr-only"
                  />
                  <span className="relative">{FILTER_LABEL[filter]}</span>
                  <span
                    data-numeric
                    className={
                      checked
                        ? 'relative text-sm font-medium text-selected-foreground'
                        : 'relative text-sm font-medium text-muted-foreground'
                    }
                  >
                    {counts[filter]}
                  </span>
                </label>
              )
            })}
          </LayoutGroup>
        </div>
      </div>
    </fieldset>
  )
}
