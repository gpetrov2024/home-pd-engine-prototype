import { differenceInCalendarDays, isValid, parseISO } from 'date-fns'
import type { IsoDate } from '@/contracts/domain'

/**
 * MyPD trip request rules and text (owner: Dylan). Pure functions, so they can
 * be tested.
 */

/** The Travel Club needs this much notice to get supplies to the destination. */
export const MIN_LEAD_DAYS = 14
/** Longest trip MyPD can plan in one request. */
export const MAX_TRIP_NIGHTS = 30

const MONTHS = [
  'january',
  'february',
  'march',
  'april',
  'may',
  'june',
  'july',
  'august',
  'september',
  'october',
  'november',
  'december',
] as const

const pad = (n: number) => String(n).padStart(2, '0')

function build(year: number, month: number, day: number): IsoDate | null {
  const iso = `${year}-${pad(month)}-${pad(day)}`
  const date = parseISO(iso)
  // Rejects dates like February 30, which roll over into the next month.
  return isValid(date) && date.getMonth() + 1 === month && date.getDate() === day ? iso : null
}

/** With no year given, the next time that date comes around, from today. */
function withYear(month: number, day: number, year: number | undefined, today: IsoDate) {
  if (year !== undefined) return build(year < 100 ? 2000 + year : year, month, day)
  const thisYear = Number(today.slice(0, 4))
  const candidate = build(thisYear, month, day)
  return candidate && candidate >= today ? candidate : build(thisYear + 1, month, day)
}

/** "jul", "july" or "sept" count; "julember" doesn't. */
const monthIndex = (word: string) => {
  const w = word.toLowerCase()
  const i = MONTHS.findIndex((name) => w.length >= 3 && name.startsWith(w))
  return i === -1 ? null : i + 1
}

/**
 * Reads a date the way people type it: "2026-07-10", "7/10", "7/10/26",
 * "July 10", "Jul 10, 2026" or "10 July". Returns null if it isn't a real date.
 */
export function parseTripDate(input: string, today: IsoDate): IsoDate | null {
  const text = input.trim().replace(/(\d)(st|nd|rd|th)\b/gi, '$1')
  if (!text) return null

  let m = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(text)
  if (m) return build(Number(m[1]), Number(m[2]), Number(m[3]))

  m = /^(\d{1,2})[/.-](\d{1,2})(?:[/.-](\d{2}|\d{4}))?$/.exec(text)
  if (m) return withYear(Number(m[1]), Number(m[2]), m[3] ? Number(m[3]) : undefined, today)

  m = /^([a-z]+)\.?\s+(\d{1,2}),?(?:\s+(\d{4}))?$/i.exec(text)
  if (m?.[1]) {
    const month = monthIndex(m[1])
    if (month) return withYear(month, Number(m[2]), m[3] ? Number(m[3]) : undefined, today)
  }

  m = /^(\d{1,2})\s+([a-z]+)\.?,?(?:\s+(\d{4}))?$/i.exec(text)
  if (m?.[2]) {
    const month = monthIndex(m[2])
    if (month) return withYear(month, Number(m[1]), m[3] ? Number(m[3]) : undefined, today)
  }
  return null
}

const at = (date: IsoDate) => new Date(`${date}T12:00:00Z`)
const long = new Intl.DateTimeFormat('en-US', {
  weekday: 'long',
  month: 'long',
  day: 'numeric',
  year: 'numeric',
  timeZone: 'UTC',
})
/** "Friday, July 10, 2026" */
export const formatTripDate = (date: IsoDate) => long.format(at(date))

export const nightsBetween = (departOn: IsoDate, returnOn: IsoDate) =>
  differenceInCalendarDays(parseISO(returnOn), parseISO(departOn))

export interface DateErrors {
  departOn?: string
  returnOn?: string
}

/** Plain-language problems with the dates, if any. */
export function checkDates(
  depart: IsoDate | null,
  ret: IsoDate | null,
  today: IsoDate,
): DateErrors {
  const errors: DateErrors = {}
  if (!depart) errors.departOn = 'Enter the day you leave, like July 10 or 7/10.'
  else if (differenceInCalendarDays(parseISO(depart), parseISO(today)) < MIN_LEAD_DAYS) {
    errors.departOn = `We need at least ${MIN_LEAD_DAYS} days to get supplies there. For a sooner trip, call your care team.`
  }
  if (!ret) errors.returnOn = 'Enter the day you come home, like July 17 or 7/17.'
  else if (depart && ret <= depart)
    errors.returnOn = 'The day you come home needs to be after the day you leave.'
  else if (depart && nightsBetween(depart, ret) > MAX_TRIP_NIGHTS) {
    errors.returnOn = `MyPD can plan trips of up to ${MAX_TRIP_NIGHTS} nights. For a longer trip, call your care team.`
  }
  return errors
}
