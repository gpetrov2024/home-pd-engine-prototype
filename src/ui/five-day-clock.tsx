import { differenceInCalendarDays, parseISO } from 'date-fns'
import type { Task } from '@/contracts/domain'
import { cn } from '@/lib/utils'

const WINDOW_DAYS = 5

/** Day number of the 5-day window (1 on the day the task is created) and days past day 5. */
export function fiveDayStatus(createdOn: string, now: Date) {
  const day = Math.max(1, differenceInCalendarDays(now, parseISO(createdOn)) + 1)
  return { day: Math.min(day, WINDOW_DAYS), overdueBy: Math.max(0, day - WINDOW_DAYS) }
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
      <div aria-hidden="true" className="flex gap-1">
        {Array.from({ length: WINDOW_DAYS }, (_, i) => (
          <span
            key={i}
            className={cn(
              'h-2 flex-1 rounded-full',
              i >= day
                ? 'bg-muted'
                : overdue
                  ? 'bg-risk-high'
                  : day >= 4
                    ? 'bg-risk-medium'
                    : 'bg-primary',
            )}
          />
        ))}
      </div>
    </div>
  )
}

export { FiveDayClock }
