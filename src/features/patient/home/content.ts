import { addDays, differenceInCalendarDays, format, parseISO } from 'date-fns'
import type { IsoDate, SupplyForecast, Treatment } from '@/contracts/domain'

/**
 * MyPD home text (owner: Dylan). Plain language for patients, about a 6th to
 * 8th grade level, with no blame. Pure functions so they can be tested.
 */

/** Days on PD before a patient stops being "new" (same as the engine). */
const NEW_PATIENT_DAYS = 90

// Dates are calendar days, so format them at midday UTC to avoid time zone slips.
const at = (date: IsoDate) => new Date(`${date}T12:00:00Z`)
const longDate = new Intl.DateTimeFormat('en-US', {
  weekday: 'long',
  month: 'long',
  day: 'numeric',
  timeZone: 'UTC',
})
const shortDay = new Intl.DateTimeFormat('en-US', { weekday: 'short', timeZone: 'UTC' })
const longDay = new Intl.DateTimeFormat('en-US', { weekday: 'long', timeZone: 'UTC' })

const shortDate = new Intl.DateTimeFormat('en-US', {
  weekday: 'short',
  month: 'short',
  day: 'numeric',
  timeZone: 'UTC',
})
const monthDay = new Intl.DateTimeFormat('en-US', {
  month: 'short',
  day: 'numeric',
  timeZone: 'UTC',
})

export const formatLongDate = (date: IsoDate) => longDate.format(at(date))
/** "Sat, Mar 21" */
export const formatShortDate = (date: IsoDate) => shortDate.format(at(date))
/** "Mar 21" */
export const formatMonthDay = (date: IsoDate) => monthDay.format(at(date))
export const formatShortDay = (date: IsoDate) => shortDay.format(at(date))
export const formatLongDay = (date: IsoDate) => longDay.format(at(date))

/** "Maria G." becomes "Maria". */
export const firstName = (name: string) => name.split(' ')[0] ?? name

const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`

/** "Week 3 at home", "14 months at home", "2 years at home". */
export function timeAtHome(pdStartDate: IsoDate, today: IsoDate): string {
  const days = Math.max(0, differenceInCalendarDays(parseISO(today), parseISO(pdStartDate)))
  if (days < NEW_PATIENT_DAYS) return `Week ${Math.floor(days / 7) + 1} at home`
  const months = Math.round(days / 30.44)
  if (months < 24) return `${plural(months, 'month')} at home`
  return `${plural(Math.floor(months / 12), 'year')} at home`
}

export const isNewPatient = (pdStartDate: IsoDate, today: IsoDate) =>
  differenceInCalendarDays(parseISO(today), parseISO(pdStartDate)) < NEW_PATIENT_DAYS

/** Label under a night's bar, if it wasn't a full treatment. */
export function nightLabel(night: Treatment): string | null {
  if (night.status === 'short') return 'Early'
  if (night.status === 'skipped') return 'Skipped'
  return null
}

function hoursAndMinutes(minutes: number): string {
  const h = Math.floor(minutes / 60)
  const m = minutes % 60
  return m === 0 ? plural(h, 'hour') : `${plural(h, 'hour')} ${plural(m, 'minute')}`
}

/** "9h", "6h 20m", "45m": short enough to sit on a chart. */
export function formatDuration(minutes: number): string {
  const h = Math.floor(minutes / 60)
  const m = Math.round(minutes % 60)
  if (h === 0) return `${m}m`
  return m === 0 ? `${h}h` : `${h}h ${m}m`
}

const TICK_MINUTES = 180

export interface ChartScale {
  /** Minutes at the top of the plot. */
  max: number
  /** Gridlines, every 3 hours from 0. */
  ticks: number[]
  /** The prescribed time, from the latest night. */
  target: number
}

/**
 * The hours chart's scale. The top sits one gridline above the longest night or the
 * prescribed time, so a value printed above a bar never runs off the chart.
 */
export function chartScale(nights: Treatment[]): ChartScale {
  const target = nights.at(-1)?.plannedMinutes ?? 0
  const longest = Math.max(target, ...nights.map((n) => n.actualMinutes))
  const max = (Math.floor(longest / TICK_MINUTES) + 1) * TICK_MINUTES
  const ticks = Array.from({ length: max / TICK_MINUTES + 1 }, (_, i) => i * TICK_MINUTES)
  return { max, ticks, target }
}

/** What a screen reader hears for one night. */
export function nightDescription(night: Treatment): string {
  const day = formatLongDay(night.date)
  if (night.status === 'skipped') return `${day}: skipped`
  const length = `${hoursAndMinutes(night.actualMinutes)} of ${hoursAndMinutes(night.plannedMinutes)}`
  return night.status === 'short'
    ? `${day}: ended early, ${length}`
    : `${day}: full treatment, ${length}`
}

export interface NightsSummary {
  /** Nights that ended early or were skipped. */
  missed: number
  /** The whole sentence, as one line of text. */
  text: string
  /** Its first part: what happened. Used as the heading of the home screen's status card. */
  headline: string
  /** The rest: why it can happen and what comes next. Empty when nothing was missed. */
  body: string
}

/**
 * The sentence under the bars. Never blames: it explains and says what happens next.
 * A care partner reads it about the patient by first name ("Maria’s last 3
 * treatments ended early"), as PRODUCT.md's patient voice asks.
 */
export function nightsSummary(
  nights: Treatment[],
  newPatient: boolean,
  /** The patient's first name, when a care partner is reading. */
  carePartnerOf?: string,
): NightsSummary {
  const forCarePartner = carePartnerOf !== undefined
  const your = forCarePartner ? `${carePartnerOf}’s` : 'your'
  const Your = forCarePartner ? `${carePartnerOf}’s` : 'Your'

  const early = nights.filter((n) => n.status === 'short').length
  const skipped = nights.filter((n) => n.status === 'skipped').length
  const missed = early + skipped
  const total = nights.length

  if (missed === 0) {
    const text =
      total === 1
        ? `${Your} treatment went the full time.`
        : `All ${total} of ${your} treatments went the full time.`
    return { missed, text, headline: text, body: '' }
  }

  // "Your last 3 treatments ended early" when the most recent nights are the ones.
  const lastRun = [...nights].reverse().findIndex((n) => n.status !== 'short')
  const recentEarly = lastRun === -1 ? total : lastRun
  let what: string
  if (skipped === 0 && recentEarly === early && early > 1) {
    what = `${Your} last ${early} treatments ended early.`
  } else if (skipped === 0) {
    what = `${early} of ${your} last ${total} treatments ended early.`
  } else if (early === 0) {
    what = `${skipped} of ${your} last ${total} treatments didn’t happen.`
  } else {
    what = `${early} of ${your} last ${total} treatments ended early, and ${skipped} didn’t happen.`
  }

  const why = !newPatient
    ? 'That can happen when life gets busy.'
    : forCarePartner
      ? 'That can happen in the first weeks at home.'
      : 'That can happen while you’re getting used to things.'
  const next = `${Your} nurse may call to see how it’s going.`
  return { missed, text: `${what} ${why} ${next}`, headline: what, body: `${why} ${next}` }
}

export interface SupplySummary {
  headline: string
  status: 'ok' | 'reorder'
  statusLabel: string
  detail: string
  /** The delivery sentence alone, for the short supplies tile. */
  delivery: string
}

const CYCLER_NOTE =
  'We estimate what’s left from your cycler (the machine that does your dialysis at night).'

export function supplySummary(supply: SupplyForecast): SupplySummary {
  const { daysLeft } = supply
  const headline = daysLeft === 0 ? 'You may be out' : `About ${plural(daysLeft, 'day')} left`
  const needsReorder = supply.reorderSuggested && !supply.nextDeliveryOn
  const delivery = supply.nextDeliveryOn
    ? `Next delivery ${formatLongDate(supply.nextDeliveryOn)}.`
    : 'No delivery is booked yet.'
  return {
    headline,
    status: needsReorder ? 'reorder' : 'ok',
    statusLabel: needsReorder ? 'Time to reorder' : 'On track',
    detail: `${delivery} ${CYCLER_NOTE}`,
    delivery,
  }
}

export interface SupplyRunway {
  /** Days shown on the bar, from today. Whole weeks, at least two. */
  span: number
  /** Days the supplies at home last. */
  lastsDays: number
  /** The day they would run out, as an ISO date. */
  runsOutOn: IsoDate
  /** Days from today to the booked delivery, if there is one. */
  deliveryIn: number | null
  /** Days with no supplies before the delivery comes (0 when it arrives in time). */
  shortDays: number
}

/** Where the supplies run out and the delivery lands, for the runway bar. */
export function supplyRunway(supply: SupplyForecast, today: IsoDate): SupplyRunway {
  const lastsDays = Math.max(0, supply.daysLeft)
  const deliveryIn = supply.nextDeliveryOn
    ? Math.max(0, differenceInCalendarDays(parseISO(supply.nextDeliveryOn), parseISO(today)))
    : null
  const furthest = Math.max(lastsDays, deliveryIn ?? 0, 1)
  return {
    span: Math.max(14, Math.ceil(furthest / 7) * 7),
    lastsDays,
    runsOutOn: format(addDays(parseISO(today), lastsDays), 'yyyy-MM-dd'),
    deliveryIn,
    shortDays: deliveryIn === null ? 0 : Math.max(0, deliveryIn - lastsDays),
  }
}

/** "J. Burnham", or "Your wife" when the care partner has no name of their own. */
export function carePartnerLabel(carePartner: { name: string; relationship: string }): string {
  return carePartner.name === carePartner.relationship
    ? `Your ${carePartner.relationship.toLowerCase()}`
    : carePartner.name
}
