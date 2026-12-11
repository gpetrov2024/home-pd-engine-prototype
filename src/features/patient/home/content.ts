import { addDays, differenceInCalendarDays, format, parseISO } from 'date-fns'
import { formatDate, tr, type Language } from '@/app/language'
import type { IsoDate, SupplyForecast, Treatment } from '@/contracts/domain'

/**
 * MyPD home text (owner: Dylan). Plain language for patients, about a 6th to
 * 8th grade level, with no blame. Pure functions so they can be tested.
 *
 * Every function takes the reader's language last and defaults to English. Spanish
 * gets a whole sentence per case, never English fragments glued together, and
 * uses "usted".
 */

/** Days on PD before a patient stops being "new" (same as the engine). */
const NEW_PATIENT_DAYS = 90

/** "Saturday, March 21" or "Sábado, 21 de marzo" */
export const formatLongDate = (date: IsoDate, lang: Language = 'en') =>
  formatDate(lang, date, { weekday: 'long', month: 'long', day: 'numeric' })
/** "Sat, Mar 21" */
export const formatShortDate = (date: IsoDate, lang: Language = 'en') =>
  formatDate(lang, date, { weekday: 'short', month: 'short', day: 'numeric' })
/** "Mar 21" */
export const formatMonthDay = (date: IsoDate, lang: Language = 'en') =>
  formatDate(lang, date, { month: 'short', day: 'numeric' })
export const formatShortDay = (date: IsoDate, lang: Language = 'en') =>
  formatDate(lang, date, { weekday: 'short' })
export const formatLongDay = (date: IsoDate, lang: Language = 'en') =>
  formatDate(lang, date, { weekday: 'long' })

/** "Maria G." becomes "Maria". */
export const firstName = (name: string) => name.split(' ')[0] ?? name

const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`

/** "Week 3 at home", "14 months at home", "2 years at home". */
export function timeAtHome(pdStartDate: IsoDate, today: IsoDate, lang: Language = 'en'): string {
  const days = Math.max(0, differenceInCalendarDays(parseISO(today), parseISO(pdStartDate)))
  if (days < NEW_PATIENT_DAYS) {
    const week = Math.floor(days / 7) + 1
    return tr(lang, `Week ${week} at home`, `Semana ${week} en casa`)
  }
  const months = Math.round(days / 30.44)
  if (months < 24) {
    return tr(
      lang,
      `${plural(months, 'month')} at home`,
      `${plural(months, 'mes', 'meses')} en casa`,
    )
  }
  const years = Math.floor(months / 12)
  return tr(lang, `${plural(years, 'year')} at home`, `${plural(years, 'año')} en casa`)
}

export const isNewPatient = (pdStartDate: IsoDate, today: IsoDate) =>
  differenceInCalendarDays(parseISO(today), parseISO(pdStartDate)) < NEW_PATIENT_DAYS

/** Label under a night's bar, if it wasn't a full treatment. */
export function nightLabel(night: Treatment, lang: Language = 'en'): string | null {
  if (night.status === 'short') return tr(lang, 'Early', 'Antes')
  if (night.status === 'skipped') return tr(lang, 'Skipped', 'Omitido')
  return null
}

function hoursAndMinutes(minutes: number, lang: Language): string {
  const h = Math.floor(minutes / 60)
  const m = minutes % 60
  const hours = tr(lang, plural(h, 'hour'), plural(h, 'hora'))
  if (m === 0) return hours
  return tr(lang, `${hours} ${plural(m, 'minute')}`, `${hours} y ${plural(m, 'minuto')}`)
}

/** "9h", "6h 20m", "45m": short enough to sit on a chart. */
export function formatDuration(minutes: number): string {
  const h = Math.floor(minutes / 60)
  const m = Math.round(minutes % 60)
  if (h === 0) return `${m}m`
  return m === 0 ? `${h}h` : `${h}h ${m}m`
}

/** "6h20", "9h", "45m": the bar label when a column is too narrow for "6h 20m". */
export function formatDurationCompact(minutes: number): string {
  const h = Math.floor(minutes / 60)
  const m = Math.round(minutes % 60)
  if (h === 0) return `${m}m`
  return m === 0 ? `${h}h` : `${h}h${String(m).padStart(2, '0')}`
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
export function nightDescription(night: Treatment, lang: Language = 'en'): string {
  const day = formatLongDay(night.date, lang)
  if (night.status === 'skipped') return tr(lang, `${day}: skipped`, `${day}: no se hizo`)
  const done = hoursAndMinutes(night.actualMinutes, lang)
  const planned = hoursAndMinutes(night.plannedMinutes, lang)
  const length = tr(lang, `${done} of ${planned}`, `${done} de ${planned}`)
  return night.status === 'short'
    ? tr(lang, `${day}: ended early, ${length}`, `${day}: terminó antes de tiempo, ${length}`)
    : tr(lang, `${day}: full treatment, ${length}`, `${day}: tratamiento completo, ${length}`)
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
  lang: Language = 'en',
): NightsSummary {
  if (lang === 'es') return nightsSummaryEs(nights, newPatient, carePartnerOf)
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

/** The same summary in Spanish, one whole sentence per case. */
function nightsSummaryEs(
  nights: Treatment[],
  newPatient: boolean,
  carePartnerOf?: string,
): NightsSummary {
  const cp = carePartnerOf
  const early = nights.filter((n) => n.status === 'short').length
  const skipped = nights.filter((n) => n.status === 'skipped').length
  const missed = early + skipped
  const total = nights.length

  if (missed === 0) {
    const text =
      total === 1
        ? cp
          ? `El tratamiento de ${cp} duró el tiempo completo.`
          : 'Su tratamiento duró el tiempo completo.'
        : cp
          ? `Los ${total} tratamientos de ${cp} duraron el tiempo completo.`
          : `Sus ${total} tratamientos duraron el tiempo completo.`
    return { missed, text, headline: text, body: '' }
  }

  const lastRun = [...nights].reverse().findIndex((n) => n.status !== 'short')
  const recentEarly = lastRun === -1 ? total : lastRun
  const ofLast = cp
    ? `de los últimos ${total} tratamientos de ${cp}`
    : `de sus últimos ${total} tratamientos`
  const endedEarly = (n: number) =>
    n === 1 ? 'terminó antes de tiempo' : 'terminaron antes de tiempo'
  const didntHappen = (n: number) => (n === 1 ? 'no se hizo' : 'no se hicieron')
  let what: string
  if (skipped === 0 && recentEarly === early && early > 1) {
    what = cp
      ? `Los últimos ${early} tratamientos de ${cp} terminaron antes de tiempo.`
      : `Sus últimos ${early} tratamientos terminaron antes de tiempo.`
  } else if (skipped === 0) {
    what = `${early} ${ofLast} ${endedEarly(early)}.`
  } else if (early === 0) {
    what = `${skipped} ${ofLast} ${didntHappen(skipped)}.`
  } else {
    what = `${early} ${ofLast} ${endedEarly(early)}, y ${skipped} ${didntHappen(skipped)}.`
  }

  const why = !newPatient
    ? 'Eso puede pasar cuando la vida se complica.'
    : cp
      ? 'Eso puede pasar en las primeras semanas en casa.'
      : 'Eso puede pasar mientras se acostumbra.'
  const next = cp
    ? `Es posible que el equipo de enfermería de ${cp} llame para ver cómo va todo.`
    : 'Es posible que su equipo de enfermería le llame para ver cómo va todo.'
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

export function supplySummary(supply: SupplyForecast, lang: Language = 'en'): SupplySummary {
  const { daysLeft } = supply
  const headline =
    daysLeft === 0
      ? tr(lang, 'You may be out', 'Puede que ya no le queden suministros')
      : tr(
          lang,
          `About ${plural(daysLeft, 'day')} left`,
          daysLeft === 1 ? 'Queda 1 día, más o menos' : `Quedan unos ${daysLeft} días`,
        )
  const needsReorder = supply.reorderSuggested && !supply.nextDeliveryOn
  const delivery = supply.nextDeliveryOn
    ? tr(
        lang,
        `Next delivery ${formatLongDate(supply.nextDeliveryOn)}.`,
        `Próxima entrega: ${formatLongDate(supply.nextDeliveryOn, lang).toLowerCase()}.`,
      )
    : tr(lang, 'No delivery is booked yet.', 'Todavía no hay una entrega programada.')
  const cyclerNote = tr(
    lang,
    'We estimate what’s left from your cycler (the machine that does your dialysis at night).',
    'Calculamos lo que le queda a partir de su cicladora (la máquina que hace su diálisis por la noche).',
  )
  return {
    headline,
    status: needsReorder ? 'reorder' : 'ok',
    statusLabel: needsReorder
      ? tr(lang, 'Time to reorder', 'Es hora de pedir más')
      : tr(lang, 'On track', 'Todo en orden'),
    detail: `${delivery} ${cyclerNote}`,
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

/** The seeded relationships in Spanish. Anything else is shown as typed. */
const RELATIONSHIP_ES: Record<string, string> = {
  daughter: 'hija',
  son: 'hijo',
  wife: 'esposa',
  husband: 'esposo',
  partner: 'pareja',
  brother: 'hermano',
  sister: 'hermana',
  friend: 'amigo o amiga',
  roommate: 'compañero de casa',
  mother: 'madre',
  father: 'padre',
}

/** "daughter", or "hija" in Spanish: lower case, for the middle of a sentence. */
export function relationshipWord(relationship: string, lang: Language = 'en'): string {
  const word = relationship.trim().toLowerCase()
  return lang === 'es' ? (RELATIONSHIP_ES[word] ?? word) : word
}

/** "J. Burnham", or "Your wife" when the care partner has no name of their own. */
export function carePartnerLabel(
  carePartner: { name: string; relationship: string },
  lang: Language = 'en',
): string {
  if (carePartner.name !== carePartner.relationship) return carePartner.name
  const word = relationshipWord(carePartner.relationship, lang)
  return tr(lang, `Your ${word}`, `Su ${word}`)
}
