import type { IsoDate, Treatment } from '@/contracts/domain'

/**
 * The numbers behind the panel's 4-week trend (owner: Theo). Pure, so the
 * captions can be tested without drawing anything.
 *
 * The comparison mirrors the engine's rules (src/engine/scoring.ts): the last
 * 7 nights against the patient's own baseline, which runs from
 * `RiskScore.baselineFrom` up to the night before those 7. The panel only has
 * the last 28 nights, so when the engine's baseline reaches further back the
 * percentage here can differ slightly from the flag reason.
 */

/** The engine's WINDOW_NIGHTS: the nights the rules look at. */
export const RECENT_NIGHTS = 7
/** The engine's MIN_BASELINE_NIGHTS: fewer than this and fluid removal isn't compared. */
export const MIN_BASELINE_NIGHTS = 5

const DAY_MS = 24 * 60 * 60 * 1000

function addDays(day: IsoDate, days: number): IsoDate {
  return new Date(Date.parse(day) + days * DAY_MS).toISOString().slice(0, 10)
}

const DATE_LABEL = new Intl.DateTimeFormat('en-US', {
  month: 'short',
  day: 'numeric',
  timeZone: 'UTC',
})
/** "Feb 3". */
export const formatNightDate = (day: IsoDate) => DATE_LABEL.format(new Date(day))

/** Hours to one decimal, e.g. 8.5. */
export const toHours = (minutes: number) => Math.round((minutes / 60) * 10) / 10

/** "1,250 mL". */
export const formatMl = (ml: number) => `${Math.round(ml).toLocaleString('en-US')} mL`

export interface TrendWindow {
  /** Index of the first baseline night shown, or null when none are shown. */
  baselineStart: number | null
  /** Baseline nights shown. */
  baselineCount: number
  baseline: Treatment[]
  /** The 7 nights the engine compared with the baseline. */
  recent: Treatment[]
  /** True when the 7 nights end on the night the flag was raised, not today. */
  flagged: boolean
  /** Index of the night the flag was raised, when it's shown. */
  flagIndex: number | null
}

/**
 * Splits the nights shown into the baseline and the 7 nights after it, by date.
 * `asOf` is the last of the 7: the night the flag was raised when there is a
 * flag, so the charts show what the engine saw then, or else the latest score.
 */
export function trendWindow(
  nights: Treatment[],
  baselineFrom: IsoDate | null,
  asOf: IsoDate,
  flagged = false,
): TrendWindow {
  const recentFrom = addDays(asOf, -(RECENT_NIGHTS - 1))
  const recent = nights.filter((n) => n.date >= recentFrom && n.date <= asOf)
  const isBaseline = (n: Treatment) =>
    baselineFrom !== null && n.date >= baselineFrom && n.date < recentFrom
  const baseline = nights.filter(isBaseline)
  const start = nights.findIndex(isBaseline)
  const flagIndex = flagged ? nights.findIndex((n) => n.date === asOf) : -1
  return {
    baselineStart: start === -1 ? null : start,
    baselineCount: baseline.length,
    baseline,
    recent,
    flagged,
    flagIndex: flagIndex === -1 ? null : flagIndex,
  }
}

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`
const missed = (nights: Treatment[]) => nights.filter((n) => n.status !== 'complete').length

/** "the last 7 nights", or "the 7 nights up to the flag". */
function recentPhrase({ recent, flagged }: TrendWindow): string {
  const count = recent.length === 1 ? 'night' : `${recent.length} nights`
  if (flagged) return `the ${count} up to the flag`
  return recent.length === 1 ? 'the last night' : `the last ${count}`
}

/** "3 of the last 7 nights short or skipped, vs. 1 of 21 baseline nights". */
export function hoursCaption(window: TrendWindow): string {
  const { baseline, recent } = window
  if (recent.length === 0) return 'No recent nights to compare yet'
  const phrase = recentPhrase(window)
  const now = missed(recent)
  if (baseline.length === 0) {
    return `${now} of ${phrase} short or skipped. No baseline nights shown to compare with.`
  }
  const before = missed(baseline)
  if (now === 0 && before === 0) {
    return `Full time on all of ${phrase}, as in the ${plural(baseline.length, 'baseline night')}`
  }
  return `${now} of ${phrase} short or skipped, vs. ${before} of ${plural(baseline.length, 'baseline night')}`
}

const average = (values: number[]) => values.reduce((sum, v) => sum + v, 0) / values.length
const removed = (nights: Treatment[]) =>
  nights.filter((n) => n.status !== 'skipped').map((n) => n.ufMl)

/**
 * The change in average fluid removed per night, the engine's way: skipped
 * nights left out, rounded to a whole percent. Null when it can't be compared.
 */
export function fluidChange({ baseline, recent }: TrendWindow): {
  pct: number
  before: number
  after: number
} | null {
  const before = removed(baseline)
  const after = removed(recent)
  if (after.length === 0 || before.length < MIN_BASELINE_NIGHTS) return null
  const beforeAvg = average(before)
  const afterAvg = average(after)
  if (beforeAvg <= 0) return null
  return {
    pct: Math.round(((afterAvg - beforeAvg) / beforeAvg) * 100),
    before: beforeAvg,
    after: afterAvg,
  }
}

/** "Fluid removal down 20% in the last 7 nights vs. baseline, 720 mL a night against 900 mL". */
export function fluidCaption(window: TrendWindow): string {
  if (window.recent.length === 0) return 'No recent nights to compare yet'
  const phrase = recentPhrase(window)
  if (removed(window.recent).length === 0) return `Every one of ${phrase} was skipped`
  const change = fluidChange(window)
  if (!change) return 'Too few baseline nights to compare fluid removal yet'
  const amounts = `${formatMl(change.after)} a night against ${formatMl(change.before)}`
  if (change.pct === 0) return `Fluid removal in ${phrase} level with baseline, ${amounts}`
  const direction = change.pct < 0 ? 'down' : 'up'
  return `Fluid removal ${direction} ${Math.abs(change.pct)}% in ${phrase} vs. baseline, ${amounts}`
}

const STATUS_WORDS: Record<Treatment['status'], string> = {
  complete: 'full time',
  short: 'ended early',
  skipped: 'skipped',
}

/** What a screen reader hears for one night of the hours chart. */
export function hoursSentence(night: Treatment, inBaseline: boolean): string {
  const day = formatNightDate(night.date)
  const tag = inBaseline ? ' Baseline night.' : ''
  if (night.status === 'skipped') return `${day}: skipped.${tag}`
  return `${day}: ${toHours(night.actualMinutes)} of ${toHours(night.plannedMinutes)} hours, ${STATUS_WORDS[night.status]}.${tag}`
}

/** What a screen reader hears for one night of the fluid chart. */
export function fluidSentence(night: Treatment, targetMl: number, inBaseline: boolean): string {
  const day = formatNightDate(night.date)
  const tag = inBaseline ? ' Baseline night.' : ''
  if (night.status === 'skipped') return `${day}: skipped, no fluid removed.${tag}`
  return `${day}: ${formatMl(night.ufMl)} removed, target ${formatMl(targetMl)}.${tag}`
}

/** Gridlines from 0 to the first step above the largest value. */
export function axisTicks(largest: number, step: number): { max: number; ticks: number[] } {
  const max = (Math.floor(Math.max(largest, 0) / step) + 1) * step
  return { max, ticks: Array.from({ length: max / step + 1 }, (_, i) => i * step) }
}
