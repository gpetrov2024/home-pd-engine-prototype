import type { Flag, Id, IsoDate, SimClock, Task } from '@/contracts/domain'
import { addDaysIso, daysBetween } from './clock'
import { getEngineData } from './data'
import { emit, on } from './events'
import { scorePatient, suggestNextStep } from './scoring'
import { resetEngine, useEngine } from './store'

/**
 * NIGHTLY CHAIN (owner: engine / Davin)
 *
 * One simulated night, as in docs/architecture.md:
 *   1. Cycler data: each patient's night arrives      -> 'night.recorded'
 *   2. Nightly score with the top 3 reasons           -> 'score.computed'
 *   3. Medium or high risk becomes a flag and a task  -> 'flag.raised'
 *   4. Tasks still open after day 5 go to the manager -> 'task.escalated'
 */

/** Flags per nurse in any 7 days, so the list stays workable (PRD). */
export const FLAG_CAP_PER_NURSE_PER_WEEK = 10
/** Days a task has before it escalates. dueOn = createdOn + this. */
export const TASK_DAYS = 5

const hasLiveTask = (tasks: Task[], patientId: Id) =>
  tasks.some((t) => t.patientId === patientId && t.status !== 'closed')

export function runNight(clock: SimClock): void {
  const data = getEngineData()
  const { date } = clock
  const { stopped, baselineFrom } = useEngine.getState()

  // 1 and 2: nights and scores
  const scores = { ...useEngine.getState().scores }
  const scored = []
  for (const patient of data.patients()) {
    if (patient.status !== 'active' || stopped[patient.id]) continue
    const treatments = data.treatments(patient.id)
    const night = treatments.find((t) => t.date === date)
    if (night) emit('night.recorded', { patientId: patient.id, treatmentId: night.id, date })

    const score = scorePatient({
      patient,
      treatments,
      supply: data.supply?.(patient.id, date),
      asOf: date,
      baselineFrom: baselineFrom[patient.id],
    })
    scores[patient.id] = score
    scored.push({ patient, score })
  }
  useEngine.setState({ scores })
  for (const { score } of scored) {
    emit('score.computed', {
      patientId: score.patientId,
      date,
      score: score.score,
      level: score.level,
    })
  }

  // 3: flags and tasks, highest score first, capped per nurse
  const state = useEngine.getState()
  const flags = [...state.flags]
  const tasks = [...state.tasks]
  let nextId = state.nextId
  const raised: Flag[] = []
  const candidates = scored
    .filter(({ score }) => score.level !== 'ok')
    .filter(({ patient }) => !hasLiveTask(tasks, patient.id))
    .sort((a, b) => b.score.score - a.score.score)

  for (const { patient, score } of candidates) {
    const thisWeek = flags.filter(
      (f) => f.nurseId === patient.nurseId && daysBetween(f.raisedOn, date) < 7,
    ).length
    if (thisWeek >= FLAG_CAP_PER_NURSE_PER_WEEK) continue

    const n = nextId++
    const flag: Flag = {
      id: `flag-${n}`,
      patientId: patient.id,
      raisedOn: date,
      level: score.level,
      reasons: score.reasons,
      nurseId: patient.nurseId,
      taskId: `task-${n}`,
    }
    tasks.push({
      id: flag.taskId,
      flagId: flag.id,
      patientId: patient.id,
      assignedTo: patient.nurseId,
      createdOn: date,
      dueOn: addDaysIso(date, TASK_DAYS),
      suggestedNextStep: suggestNextStep(score),
      status: 'open',
    })
    flags.push(flag)
    raised.push(flag)
  }

  // 4: escalate tasks still open after their 5 days
  const escalated: Task[] = []
  const updatedTasks = tasks.map((t) => {
    if (t.status !== 'open' || date <= t.dueOn) return t
    const next: Task = {
      ...t,
      status: 'escalated',
      escalatedOn: date,
      escalatedTo: data.clinicManagerId,
    }
    escalated.push(next)
    return next
  })

  useEngine.setState({ flags, tasks: updatedTasks, nextId })
  for (const f of raised) {
    emit('flag.raised', { flagId: f.id, taskId: f.taskId, patientId: f.patientId, level: f.level })
  }
  for (const t of escalated) {
    emit('task.escalated', {
      taskId: t.id,
      patientId: t.patientId,
      escalatedTo: t.escalatedTo ?? '',
    })
  }
}

function stopScoring(patientId: Id, why: 'exited' | 'consent-withdrawn'): void {
  useEngine.setState((s) => {
    const scores = { ...s.scores }
    delete scores[patientId]
    return { stopped: { ...s.stopped, [patientId]: why }, scores }
  })
}

/**
 * After an exit or a consent withdrawal the engine stops watching the patient,
 * so their open or escalated task closes and can't reach the clinic manager.
 * No outcome is written: nothing was called, so the model learns nothing false.
 */
function closeOpenTasks(patientId: Id, on: IsoDate): void {
  useEngine.setState((s) => ({
    tasks: s.tasks.map((t) =>
      t.patientId === patientId && t.status !== 'closed'
        ? { ...t, status: 'closed', closedOn: on }
        : t,
    ),
  }))
}

function resetBaseline(patientId: Id, from: IsoDate): void {
  useEngine.setState((s) => ({ baselineFrom: { ...s.baselineFrom, [patientId]: from } }))
}

/** Subscribes the engine to the events it reacts to. Returns an unsubscribe. */
export function startEngine(): () => void {
  const offs = [
    on('sim.day.advanced', runNight),
    on('patient.exited', (e) => {
      stopScoring(e.patientId, 'exited')
      closeOpenTasks(e.patientId, e.date)
    }),
    on('consent.withdrawn', (e) => {
      stopScoring(e.patientId, 'consent-withdrawn')
      closeOpenTasks(e.patientId, e.date)
    }),
    on('prescription.changed', (e) => resetBaseline(e.patientId, e.effectiveFrom)),
    on('demo.reset', resetEngine),
  ]
  return () => offs.forEach((off) => off())
}
