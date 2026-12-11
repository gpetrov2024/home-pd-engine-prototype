import { differenceInCalendarDays, isValid, parseISO } from 'date-fns'
import { formatDate, tr, type Language } from '@/app/language'
import type { IsoDate } from '@/contracts/domain'

/**
 * MyPD trip request rules and text (owner: Dylan). Pure functions, so they can
 * be tested.
 */

/** The Travel Club needs this much notice to get supplies to the destination. */
export const MIN_LEAD_DAYS = 14
/** Longest trip MyPD can plan in one request. */
export const MAX_TRIP_NIGHTS = 30

const MONTHS_EN = [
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

/** Spanish names too, so "10 de julio" works. "setiembre" is a common spelling. */
const MONTHS_ES = [
  'enero',
  'febrero',
  'marzo',
  'abril',
  'mayo',
  'junio',
  'julio',
  'agosto',
  'septiembre',
  'octubre',
  'noviembre',
  'diciembre',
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

/**
 * "jul", "july", "julio" or "sept" count; "julember" doesn't. Where an English and a
 * Spanish prefix overlap ("mar", "may"), they name the same month.
 */
const monthIndex = (word: string) => {
  const w = word.toLowerCase()
  if (w.length < 3) return null
  if ('setiembre'.startsWith(w)) return 9
  for (const list of [MONTHS_EN, MONTHS_ES]) {
    const i = list.findIndex((name) => name.startsWith(w))
    if (i !== -1) return i + 1
  }
  return null
}

/**
 * Reads a date the way people type it: "2026-07-10", "7/10", "7/10/26",
 * "July 10", "Jul 10, 2026", "10 July", "10 de julio" or "10 de julio de 2026".
 * Numbers are read month first, as on US forms. Returns null if it isn't a real date.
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

  m = /^(\d{1,2})\s+(?:de\s+)?([a-zñ]+)\.?,?(?:\s+(?:de(?:l)?\s+)?(\d{4}))?$/i.exec(text)
  if (m?.[2]) {
    const month = monthIndex(m[2])
    if (month) return withYear(month, Number(m[1]), m[3] ? Number(m[3]) : undefined, today)
  }
  return null
}

/** "Friday, July 10, 2026" or "Viernes, 10 de julio de 2026" */
export const formatTripDate = (date: IsoDate, lang: Language = 'en') =>
  formatDate(lang, date, { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })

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
  lang: Language = 'en',
): DateErrors {
  const errors: DateErrors = {}
  if (!depart) {
    errors.departOn = tr(
      lang,
      'Enter the day you leave, like July 10 or 7/10.',
      'Escriba el día en que sale, por ejemplo 10 de julio.',
    )
  } else if (differenceInCalendarDays(parseISO(depart), parseISO(today)) < MIN_LEAD_DAYS) {
    errors.departOn = tr(
      lang,
      `We need at least ${MIN_LEAD_DAYS} days to get supplies there. For a sooner trip, call your care team.`,
      `Necesitamos al menos ${MIN_LEAD_DAYS} días para enviar los suministros. Para un viaje antes, llame a su equipo de atención.`,
    )
  }
  if (!ret) {
    errors.returnOn = tr(
      lang,
      'Enter the day you come home, like July 17 or 7/17.',
      'Escriba el día en que regresa, por ejemplo 17 de julio.',
    )
  } else if (depart && ret <= depart) {
    errors.returnOn = tr(
      lang,
      'The day you come home needs to be after the day you leave.',
      'El día en que regresa tiene que ser después del día en que sale.',
    )
  } else if (depart && nightsBetween(depart, ret) > MAX_TRIP_NIGHTS) {
    errors.returnOn = tr(
      lang,
      `MyPD can plan trips of up to ${MAX_TRIP_NIGHTS} nights. For a longer trip, call your care team.`,
      `MyPD puede planear viajes de hasta ${MAX_TRIP_NIGHTS} noches. Para un viaje más largo, llame a su equipo de atención.`,
    )
  }
  return errors
}
