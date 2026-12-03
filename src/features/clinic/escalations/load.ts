import type { IsoDate, RiskLevel, SuggestedNextStep } from '@/contracts/domain'
import { fetchEscalations, type PreviewState } from '@/mocks/api'
import { fiveDayStatus } from '@/ui/five-day-clock'
import { daysBetween } from '../risk-list/rows'
import { STAFF } from '../risk-list/staff'

/** One task still open past day 5, as the clinic manager sees it (J1-B2-b). */
export interface EscalationRow {
  taskId: string
  patient: { id: string; name: string }
  level: RiskLevel
  /** The flag's top reason, or null when the engine gave none. */
  topReason: string | null
  /** The nurse the task is assigned to, e.g. "J. Alvarez", or null if they aren't on file. */
  nurse: string | null
  createdOn: IsoDate
  escalatedOn: IsoDate | null
  /** Whole days since the task was created. */
  daysOpen: number
  /** Days past the 5-day clock, counted the same way as the shared clock. */
  daysPast: number
  suggestedNextStep: SuggestedNextStep
}

export interface EscalationsData {
  today: IsoDate
  /** Open longest first (serial position: the most urgent is read first). */
  rows: EscalationRow[]
}

const RISK_ORDER: Record<RiskLevel, number> = { high: 0, medium: 1, ok: 2 }

/** Loads the escalated tasks from the simulated Dynamics 365 service. */
export async function loadEscalations(preview?: PreviewState): Promise<EscalationsData> {
  const { clock, tasks } = await fetchEscalations(preview)
  const today = clock.date
  const now = new Date(`${today}T12:00:00`)
  const rows = tasks.map(({ task, flag, patient }): EscalationRow => ({
    taskId: task.id,
    patient: { id: patient.id, name: patient.name },
    level: flag.level,
    topReason: flag.reasons[0]?.label ?? null,
    // STAND-IN: the mock API doesn't send staff names yet (see staff.ts).
    nurse: STAFF[task.assignedTo]?.name ?? null,
    createdOn: task.createdOn,
    escalatedOn: task.escalatedOn ?? null,
    daysOpen: daysBetween(task.createdOn, today),
    daysPast: fiveDayStatus(task.createdOn, now).overdueBy,
    suggestedNextStep: task.suggestedNextStep,
  }))
  return { today, rows: sortEscalations(rows) }
}

/** Open longest first, then higher risk, then by name so the order never jumps. */
export function sortEscalations(rows: EscalationRow[]): EscalationRow[] {
  return [...rows].sort(
    (a, b) =>
      a.createdOn.localeCompare(b.createdOn) ||
      RISK_ORDER[a.level] - RISK_ORDER[b.level] ||
      a.patient.name.localeCompare(b.patient.name),
  )
}
