import { addDays, differenceInCalendarDays, format, parseISO } from 'date-fns'
import type { IsoDate, SimClock } from '@/contracts/domain'

/**
 * SIMULATED DATES (owner: engine / Davin)
 *
 * The demo never reads the real clock. Day 0 is DEMO_START_DATE, and each
 * "move forward one night" adds one day. Seed data uses the same start date.
 */

/** Day 0 of the demo, a Monday. Seed histories are dated relative to this. */
export const DEMO_START_DATE: IsoDate = '2026-03-02'

export function toIsoDate(date: Date): IsoDate {
  return format(date, 'yyyy-MM-dd')
}

export function addDaysIso(date: IsoDate, n: number): IsoDate {
  return toIsoDate(addDays(parseISO(date), n))
}

/** Whole calendar days from `from` to `to` (negative if `to` is earlier). */
export function daysBetween(from: IsoDate, to: IsoDate): number {
  return differenceInCalendarDays(parseISO(to), parseISO(from))
}

export function clockForDay(day: number): SimClock {
  return { day, date: addDaysIso(DEMO_START_DATE, day) }
}
