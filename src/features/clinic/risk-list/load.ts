import type { IsoDate } from '@/contracts/domain'
import { fetchRiskList, fetchTasks, type PreviewState } from '@/mocks/api'
import type { RiskListRow } from './rows'
import { NURSE_ID } from './staff'

export interface RiskListData {
  /** The simulated date. */
  today: IsoDate
  /** Flagged patients with an open or escalated task, plus the calls done today. */
  rows: RiskListRow[]
  /** Scored patients on the nurse's caseload with nothing to do today. */
  notFlagged: number
  /** Patients on the nurse's caseload, scored or not. */
  caseload: number
  /** Patients the engine has scored. 0 before the first night. */
  scored: number
}

/** Why the list is empty, if it is. Each case gets its own message. */
export type ListSituation = 'no-caseload' | 'not-scored-yet' | 'none-flagged' | 'flagged'

export function listSituation(data: RiskListData): ListSituation {
  if (data.rows.length > 0) return 'flagged'
  if (data.caseload === 0) return 'no-caseload'
  if (data.scored === 0) return 'not-scored-yet'
  return 'none-flagged'
}

/**
 * Loads today's calls from the mock Fabric and Dynamics APIs (simulated).
 * A logged outcome closes the task, so calls done today come from the tasks
 * closed today. "Not at risk" dismissals are left out: they weren't calls.
 */
export async function loadRiskList(preview?: PreviewState): Promise<RiskListData> {
  const [list, closed] = await Promise.all([
    fetchRiskList({ nurseId: NURSE_ID }, preview),
    fetchTasks({ status: ['closed'], assignedTo: NURSE_ID }, preview),
  ])
  const today = list.clock.date
  const scored = list.rows.filter((row) => row.engineStatus === 'scored')

  const rows: RiskListRow[] = []
  for (const row of scored) {
    if (!row.task || !row.score) continue
    rows.push({
      patient: row.patient,
      // The reasons as they were when the flag was raised, the same ones the patient
      // panel shows, so the row and the panel never disagree.
      score: { ...row.score, reasons: row.flag?.reasons ?? row.score.reasons },
      task: row.task,
      call: { state: 'not-started' },
      prescriptionChangedOn: row.baselineResetOn ?? undefined,
    })
  }

  const doneToday = closed.tasks.filter(
    ({ task, outcome }) => task.closedOn === today && outcome?.action !== 'not-at-risk',
  )
  for (const { task, patient } of doneToday) {
    const row = scored.find((r) => r.patient.id === patient.id)
    if (!row?.score || rows.some((r) => r.patient.id === patient.id)) continue
    rows.push({
      patient,
      score: row.score,
      task,
      call: { state: 'done', on: today },
      prescriptionChangedOn: row.baselineResetOn ?? undefined,
    })
  }

  const listed = new Set(rows.map((row) => row.patient.id))
  const notFlagged = scored.filter((row) => !listed.has(row.patient.id)).length
  return { today, rows, notFlagged, caseload: list.rows.length, scored: scored.length }
}
