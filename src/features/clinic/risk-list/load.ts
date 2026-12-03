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
      score: row.score,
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
  return { today, rows, notFlagged }
}
