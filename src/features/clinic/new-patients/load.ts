import type { IsoDate, RiskLevel } from '@/contracts/domain'
import { fetchRiskList, type PreviewState, type RiskListRow as ApiRow } from '@/mocks/api'
import { NURSE_ID } from '../risk-list/staff'

/** One patient in their first 90 days, as the nurse sees them (J2-B2-b). */
export interface NewPatientRow {
  id: string
  name: string
  /** Days on home PD, 0 to 89. */
  day: number
  /** Where the engine stands with this patient. */
  status: 'scored' | 'not-scored-yet' | 'exited' | 'consent-withdrawn'
  /** null until scored. */
  level: RiskLevel | null
  /** The top reasons, at most 3. */
  reasons: string[]
  /** Flagged in the first 90 days, scored with the tighter thresholds (J2-B2-a), with a task open. */
  earlyFlag: boolean
  /** The early flag came only from the tighter thresholds: the usual ones would have left this "On track". */
  onlyTighterThresholds: boolean
}

export interface Stage {
  label: string
  from: number
  to: number
  rows: NewPatientRow[]
}

export interface NewPatientsData {
  today: IsoDate
  stages: Stage[]
  total: number
  earlyFlags: number
}

/** The first 90 days in four stretches: the first two weeks matter most. */
export const STAGES = [
  { label: 'Days 0 to 14', from: 0, to: 14 },
  { label: 'Days 15 to 30', from: 15, to: 30 },
  { label: 'Days 31 to 60', from: 31, to: 60 },
  { label: 'Days 61 to 90', from: 61, to: 90 },
] as const

const RISK_ORDER: Record<RiskLevel, number> = { high: 0, medium: 1, ok: 2 }

export function toNewPatientRow(row: ApiRow): NewPatientRow {
  const scored = row.engineStatus === 'scored' && row.score !== null
  return {
    id: row.patient.id,
    name: row.patient.name,
    day: row.daysOnPd,
    status: row.engineStatus,
    level: scored ? (row.score?.level ?? null) : null,
    reasons: scored ? (row.score?.reasons ?? []).slice(0, 3).map((r) => r.label) : [],
    earlyFlag:
      scored &&
      row.task !== null &&
      row.task.status !== 'closed' &&
      row.score?.newPatientThresholds === true,
    onlyTighterThresholds: scored && row.score?.flaggedOnlyByNewPatientThresholds === true,
  }
}

/** Early flags first, then higher risk, then the newest patient. */
export function sortNewPatients(rows: NewPatientRow[]): NewPatientRow[] {
  const rank = (r: NewPatientRow) => (r.level ? RISK_ORDER[r.level] : 3)
  return [...rows].sort(
    (a, b) =>
      Number(b.earlyFlag) - Number(a.earlyFlag) ||
      rank(a) - rank(b) ||
      a.day - b.day ||
      a.name.localeCompare(b.name),
  )
}

export async function loadNewPatients(preview?: PreviewState): Promise<NewPatientsData> {
  const list = await fetchRiskList({ nurseId: NURSE_ID, newOnly: true }, preview)
  const rows = list.rows.filter((r) => r.isNew).map(toNewPatientRow)
  const stages = STAGES.map((stage) => ({
    ...stage,
    rows: sortNewPatients(rows.filter((r) => r.day >= stage.from && r.day <= stage.to)),
  }))
  return {
    today: list.clock.date,
    stages,
    total: rows.length,
    earlyFlags: rows.filter((r) => r.earlyFlag).length,
  }
}
