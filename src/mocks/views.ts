import type { Id, Patient, SimClock, StaffMember, SupplyForecast, Task } from '@/contracts/domain'
import { daysBetween } from '@/engine/clock'
import { setEngineData } from '@/engine/data'
import { isNewPatient } from '@/engine/scoring'
import { useSimulation } from '@/engine/simulation'
import { useEngine } from '@/engine/store'
import { previousPrescriptions, seedEngineData, staff } from '@/mocks/seed'
import type { RiskListRow, TaskView } from './api'
import { useMockServer } from './service'

/**
 * WHAT THE MOCK SERVICES READ (owner: engine / Davin)
 *
 * Joins Dylan's seed data with the engine's live state into the shapes in
 * api.ts. Also plugs the seed into the engine, so moving forward one night
 * scores the demo personas.
 */

/** A reorder placed in MyPD stops the "reorder not placed" reason. */
function supply(patientId: Id, asOf: string): SupplyForecast | undefined {
  const base = seedEngineData.supply(patientId, asOf)
  if (!base || !useMockServer.getState().reordered.includes(patientId)) return base
  return { ...base, reorderSuggested: false }
}

setEngineData({ ...seedEngineData, supply })

export function today(): SimClock {
  const { day, date } = useSimulation.getState()
  return { day, date }
}

/** The seed patient, with any care partner change made in MyPD. */
function withCarePartner(patient: Patient): Patient {
  const { carePartners } = useMockServer.getState()
  if (!(patient.id in carePartners)) return patient
  const { carePartner: _seed, ...rest } = patient
  const changed = carePartners[patient.id]
  return changed ? { ...rest, carePartner: changed } : rest
}

export function allPatients(): Patient[] {
  return seedEngineData.patients().map(withCarePartner)
}

export function findPatient(id: Id): Patient | undefined {
  return allPatients().find((p) => p.id === id)
}

const isLive = (t: Task) => t.status !== 'closed'

export function riskRow(patient: Patient): RiskListRow {
  const { date } = today()
  const engine = useEngine.getState()
  const exit = useMockServer.getState().exits.find((e) => e.patientId === patient.id)
  const stopped = engine.stopped[patient.id]
  const task = engine.tasks.find((t) => t.patientId === patient.id && isLive(t)) ?? null
  const score = stopped ? null : (engine.scores[patient.id] ?? null)
  const hadRxChange = previousPrescriptions.some((p) => p.patientId === patient.id)

  return {
    patient: exit ? { ...patient, status: 'exited' } : patient,
    daysOnPd: daysBetween(patient.pdStartDate, date),
    isNew: isNewPatient(patient, date),
    engineStatus: stopped ?? (score ? 'scored' : 'not-scored-yet'),
    score,
    flag: task ? (engine.flags.find((f) => f.id === task.flagId) ?? null) : null,
    task,
    baselineResetOn:
      engine.baselineFrom[patient.id] ?? (hadRxChange ? patient.prescription.effectiveFrom : null),
  }
}

/** Highest score first; not scored last, by name. */
export function rankRows(rows: RiskListRow[]): RiskListRow[] {
  return [...rows].sort(
    (a, b) =>
      (b.score?.score ?? -1) - (a.score?.score ?? -1) ||
      a.patient.name.localeCompare(b.patient.name),
  )
}

export function taskView(task: Task): TaskView | undefined {
  const engine = useEngine.getState()
  const flag = engine.flags.find((f) => f.id === task.flagId)
  const patient = findPatient(task.patientId)
  if (!flag || !patient) return undefined
  return {
    task,
    flag,
    patient,
    outcome: engine.outcomes.find((o) => o.id === task.outcomeId) ?? null,
  }
}

export function taskViews(tasks: Task[]): TaskView[] {
  return tasks
    .map(taskView)
    .filter((v): v is TaskView => v !== undefined)
    .sort((a, b) => a.task.dueOn.localeCompare(b.task.dueOn))
}

export function allStaff(): StaffMember[] {
  return [...staff]
}
