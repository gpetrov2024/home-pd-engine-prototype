import { addDays, differenceInCalendarDays, format, parseISO } from 'date-fns'
import type { IsoDate } from '@/contracts/domain'

/**
 * Seed dates are written as demo days: 0 is the demo start, -18 is 18 days
 * before it, 1 is the first night the presenter moves forward to.
 *
 * Same date as the engine's DEMO_START_DATE (seed.test.ts checks they match).
 */
export const SEED_START_DATE: IsoDate = '2026-03-02'

export function dayToDate(day: number): IsoDate {
  return format(addDays(parseISO(SEED_START_DATE), day), 'yyyy-MM-dd')
}

export function dateToDay(date: IsoDate): number {
  return differenceInCalendarDays(parseISO(date), parseISO(SEED_START_DATE))
}
