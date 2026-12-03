import { differenceInCalendarDays, parseISO } from 'date-fns'
import type { Task } from '@/contracts/domain'
import { cn } from '@/lib/utils'

const WINDOW_DAYS = 5

/**
 * Day of the 5-day window and days past it. Counts days since `createdOn`, so
 * day 5 is `dueOn` (createdOn + 5, per the Task contract); the creation day shows as day 1.
 */
export function fiveDayStatus(createdOn: string, now: Date) {
  const days = differenceInCalendarDays(now, parseISO(createdOn))
  return {
    day: Math.min(Math.max(1, days), WINDOW_DAYS),
    overdueBy: Math.max(0, days - WINDOW_DAYS),
  }
}

/** How far a task is through its 5 days before it escalates to the clinic manager. */
function FiveDayClock({ createdOn, now = new Date() }: Pick<Task, 'createdOn'> & { now?: Date }) {
  const { day, overdueBy } = fiveDayStatus(createdOn, now)
  const overdue = overdueBy > 0
  return (
    <div data-slot="five-day-clock" className="flex flex-col gap-1.5">
      <p
        className={cn(
          'text-meta font-semibold',
          overdue ? 'text-risk-high' : day >= 4 ? 'text-risk-medium' : 'text-foreground',
        )}
      >
        {overdue
          ? `Overdue by ${overdueBy} ${overdueBy === 1 ? 'day' : 'days'}`
          : `Day ${day} of 5`}
      </p>
      <div aria-hidden="true" className="flex gap-0.5">
        {Array.from({ length: WINDOW_DAYS }, (_, i) => (
          <span
            key={i}
            className={cn(
              'h-1 w-2.5 rounded-[1px]',
              i >= day
                ? 'bg-border'
                : overdue
                  ? 'bg-risk-high'
                  : day >= 4
                    ? 'bg-risk-medium'
                    : 'bg-foreground',
            )}
          />
        ))}
      </div>
    </div>
  )
}

export { FiveDayClock }
