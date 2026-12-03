const days = (n: number) => `${n} ${n === 1 ? 'day' : 'days'}`

/** "Open 6 days" */
export const openText = (daysOpen: number) => `Open ${days(daysOpen)}`

/** "Overdue by 1 day", the same words as the shared 5-day clock. */
export const overdueText = (daysPast: number) => `Overdue by ${days(daysPast)}`

/** "3 tasks past day 5" */
export const countText = (count: number) => `${count} ${count === 1 ? 'task' : 'tasks'} past day 5`
