import type {
  IsoDate,
  Patient,
  RiskLevel,
  RiskScore,
  Task,
  TreatmentStatus,
} from '@/contracts/domain'
import { fiveDayStatus } from '@/ui/five-day-clock'

/**
 * One row of the risk list, built only from the shared types in src/contracts.
 * Today the rows come from sample-rows.ts. When the mock data services land
 * (#28), they fill this same shape, so the screen does not change.
 */
export interface RiskListRow {
  patient: Pick<Patient, 'id' | 'name' | 'pdStartDate' | 'therapy'>
  score: Pick<RiskScore, 'score' | 'level' | 'reasons' | 'baselineFrom'>
  task: Pick<
    Task,
    'id' | 'createdOn' | 'suggestedNextStep' | 'status' | 'escalatedOn' | 'escalatedTo'
  >
  /** What happened with today's call to this patient. */
  call: CallStatus
  /**
   * The last 14 nights, oldest first, from each night's Treatment status. null
   * means no data has arrived for that night yet.
   */
  nights: (TreatmentStatus | null)[]
  /** Set when a prescription change reset this patient's baseline (J1-X-b). */
  prescriptionChangedOn?: IsoDate
}

/**
 * STAND-IN until call attempts are part of src/contracts (to request from
 * Grace). The contracts only record one outcome per task, with a date but no
 * time, and nothing for a call nobody answered. `at` is an ISO date-time.
 */
export type CallStatus =
  { state: 'not-started' } | { state: 'no-answer'; at: string } | { state: 'done'; at: string }

export interface CallProgress {
  /** "1 of 7 calls done today" */
  headline: string
  /** "1 no answer, 5 not started", or null when there is nothing left to say */
  detail: string | null
}

/** The call count in the page header, so the nurse sees how far through the day's calls they are. */
export function callProgress(rows: RiskListRow[]): CallProgress {
  if (rows.length === 0) return { headline: 'No calls on your list today', detail: null }
  const count = (state: CallStatus['state']) =>
    rows.filter((row) => row.call.state === state).length
  const done = count('done')
  const parts = [
    [count('no-answer'), 'no answer'],
    [count('not-started'), 'not started'],
  ]
    .filter(([n]) => Number(n) > 0)
    .map(([n, label]) => `${n} ${label}`)
  return {
    headline: `${done} of ${rows.length} ${rows.length === 1 ? 'call' : 'calls'} done today`,
    detail: parts.length > 0 ? parts.join(', ') : null,
  }
}

const NEW_PATIENT_DAYS = 90
const MS_PER_DAY = 24 * 60 * 60 * 1000

/** Whole days from `from` to `to`, both calendar dates like "2026-12-01". */
export function daysBetween(from: IsoDate, to: IsoDate): number {
  return Math.round((Date.parse(to) - Date.parse(from)) / MS_PER_DAY)
}

const RISK_ORDER: Record<RiskLevel, number> = { high: 0, medium: 1, ok: 2 }

/**
 * Ranked by risk, then by days left on the 5-day clock (overdue first, then
 * fewest days left), as the v2 hero screen's sort note says. The engine's score
 * breaks ties. It only orders the list and is never shown.
 */
export function rankRows(rows: RiskListRow[], today: IsoDate): RiskListRow[] {
  return [...rows].sort(
    (a, b) =>
      RISK_ORDER[a.score.level] - RISK_ORDER[b.score.level] ||
      clockSortKey(b, today) - clockSortKey(a, today) ||
      b.score.score - a.score.score,
  )
}

export function isNewPatient(row: RiskListRow, today: IsoDate): boolean {
  return daysBetween(row.patient.pdStartDate, today) <= NEW_PATIENT_DAYS
}

/** "New, day 21 of 90" for new patients, otherwise "14 months on PD" or "2 years on PD". */
export function patientContext(row: RiskListRow, today: IsoDate): string {
  const days = daysBetween(row.patient.pdStartDate, today)
  if (days <= NEW_PATIENT_DAYS) return `New, day ${days} of ${NEW_PATIENT_DAYS}`
  const start = new Date(row.patient.pdStartDate)
  const now = new Date(today)
  const months =
    (now.getUTCFullYear() - start.getUTCFullYear()) * 12 +
    (now.getUTCMonth() - start.getUTCMonth()) -
    (now.getUTCDate() < start.getUTCDate() ? 1 : 0)
  if (months < 24) return `${months} months on PD`
  const years = Math.floor(months / 12)
  return `${years} years on PD`
}

export interface ClockState {
  /** Day of the 5-day clock, counted the same way as the shared FiveDayClock. */
  day: number
  overdueBy: number
}

/** Uses the shared clock's own counting, so the ranking and filters match what it shows. */
export function clockState(row: RiskListRow, today: IsoDate): ClockState {
  return fiveDayStatus(row.task.createdOn, new Date(`${today}T12:00:00`))
}

/** Overdue tasks first, then the furthest along the clock. */
function clockSortKey(row: RiskListRow, today: IsoDate): number {
  const { day, overdueBy } = clockState(row, today)
  return day + overdueBy
}

export const RISK_LABEL: Record<RiskLevel, string> = {
  high: 'High risk',
  medium: 'Medium risk',
  ok: 'On track',
}

export type RiskListFilter = 'all' | 'new' | 'overdue'

export const FILTER_LABEL: Record<RiskListFilter, string> = {
  all: 'All flagged',
  new: 'New, first 90 days',
  overdue: 'Overdue',
}

/** The filter lives in the URL (?filter=overdue), so a presenter can link straight to it. */
export interface RiskListSearch {
  filter?: Exclude<RiskListFilter, 'all'>
}

export function parseRiskListSearch(search: Record<string, unknown>): RiskListSearch {
  return search.filter === 'new' || search.filter === 'overdue' ? { filter: search.filter } : {}
}

/** J1-B1-b: narrow the list to new patients or to tasks past the 5-day clock. */
export function matchesFilter(row: RiskListRow, filter: RiskListFilter, today: IsoDate): boolean {
  if (filter === 'new') return isNewPatient(row, today)
  if (filter === 'overdue') return clockState(row, today).overdueBy > 0
  return true
}

/**
 * "11 complete, 3 ended early", "13 complete, last night not received yet".
 * A new patient may have fewer than 14 nights, so the count says so.
 */
export function nightsSummary(nights: (TreatmentStatus | null)[]): string {
  const count = (status: TreatmentStatus | null) => nights.filter((n) => n === status).length
  if (nights.length === 0) return 'No nights recorded yet'
  if (count(null) === nights.length) return 'No data received for these nights yet'
  const parts = [`${count('complete')} complete`]
  if (count('short') > 0) parts.push(`${count('short')} ended early`)
  if (count('skipped') > 0) parts.push(`${count('skipped')} skipped`)
  const missing = count(null)
  if (missing === 1 && nights.at(-1) === null) parts.push('last night not received yet')
  else if (missing > 0)
    parts.push(`${missing} ${missing === 1 ? 'night' : 'nights'} not received yet`)
  const summary = parts.join(', ')
  return nights.length < 14 ? `${summary} (only ${nights.length} nights so far)` : summary
}
