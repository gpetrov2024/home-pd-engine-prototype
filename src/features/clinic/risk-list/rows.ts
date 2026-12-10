import type { IsoDate, Patient, RiskLevel, RiskScore, Task } from '@/contracts/domain'
import type { PreviewState } from '@/mocks/api'
import { fiveDayStatus } from '@/ui/five-day-clock'

/**
 * One row of the risk list, built only from the shared types in src/contracts.
 * load.ts fills it from the mock API.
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
  /** Set when a prescription change reset this patient's baseline (J1-X-b). */
  prescriptionChangedOn?: IsoDate
}

/**
 * STAND-IN until call attempts are part of src/contracts (to request from
 * Grace). The contracts only record one outcome per task, with a date but no
 * time, and nothing for a call nobody answered, so "No answer" and the call
 * time wait for that.
 */
export type CallStatus =
  | { state: 'not-started' }
  /** `saving` is the optimistic state: shown as done while the server confirms it. */
  | { state: 'done'; on: IsoDate; saving?: boolean }

/** Marks one patient's call done before the server answers (optimistic update). */
export function markCallSaving(rows: RiskListRow[], patientId: string, today: IsoDate) {
  return rows.map((row) =>
    row.patient.id === patientId
      ? { ...row, call: { state: 'done' as const, on: today, saving: true } }
      : row,
  )
}

export interface CallProgress {
  /** "1 of 7 calls done today" */
  headline: string
  /** "5 not started", or null when there is nothing left to say */
  detail: string | null
}

/** The call count in the page header, so the nurse sees how far through the day's calls they are. */
export function callProgress(rows: RiskListRow[]): CallProgress {
  if (rows.length === 0) return { headline: 'No calls on your list today', detail: null }
  const done = rows.filter((row) => row.call.state === 'done').length
  const notStarted = rows.length - done
  return {
    headline: `${done} of ${rows.length} ${rows.length === 1 ? 'call' : 'calls'} done today`,
    detail: notStarted > 0 ? `${notStarted} not started` : null,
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
  all: 'All',
  new: 'New starters',
  overdue: 'Overdue',
}

/**
 * The filter lives in the URL (?filter=overdue), so a presenter can link straight to it.
 * ?state=loading, empty or error shows that version of the screen on purpose.
 */
export interface RiskListSearch {
  filter?: Exclude<RiskListFilter, 'all'>
  state?: PreviewState
  /** The patient whose panel is open (#33), e.g. "p-maria". */
  patient?: string
}

const PREVIEW_STATES: readonly PreviewState[] = ['loading', 'empty', 'error']

export function parseRiskListSearch(search: Record<string, unknown>): RiskListSearch {
  const result: RiskListSearch = {}
  if (search.filter === 'new' || search.filter === 'overdue') result.filter = search.filter
  const state = PREVIEW_STATES.find((s) => s === search.state)
  if (state) result.state = state
  if (typeof search.patient === 'string' && search.patient.length > 0) {
    result.patient = search.patient
  }
  return result
}

/** J1-B1-b: narrow the list to new patients or to tasks past the 5-day clock. */
export function matchesFilter(row: RiskListRow, filter: RiskListFilter, today: IsoDate): boolean {
  if (filter === 'new') return isNewPatient(row, today)
  if (filter === 'overdue') return clockState(row, today).overdueBy > 0
  return true
}

export interface ReasonLines {
  /** The top reason, shown in full. null when the engine gave no reasons. */
  main: string | null
  /** The next two reasons on one "Also:" line, or null. */
  also: string | null
  /** J1-X-b: the score is measured against a baseline reset by a prescription change. */
  baselineReset: boolean
}

/** J1-B1-a: the top reasons for a flag, at most 3, as one main line and an "Also:" line. */
export function reasonLines(row: RiskListRow): ReasonLines {
  const [first, ...rest] = row.score.reasons.slice(0, 3)
  const lowerFirst = (text: string) => text.charAt(0).toLowerCase() + text.slice(1)
  return {
    main: first ? first.label : null,
    also: rest.length > 0 ? rest.map((reason) => lowerFirst(reason.label)).join(', ') : null,
    baselineReset:
      row.prescriptionChangedOn !== undefined &&
      row.score.baselineFrom === row.prescriptionChangedOn,
  }
}
