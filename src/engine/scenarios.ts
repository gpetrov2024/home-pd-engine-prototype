import type { Id, Patient, Task } from '@/contracts/domain'
import { getEngineData } from './data'
import { emit, on } from './events'
import { useSimulation } from './simulation'
import { useEngine } from './store'

/**
 * DEMO SCENARIOS (owner: engine / Davin)
 *
 * Shortcuts the presenter runs from Under the hood (#40), each showing one
 * must-have requirement. A scenario only uses what the real flow uses: it moves
 * the clock and sends the same events the simulated systems send.
 *
 * Run one with runScenario(id), or from anywhere with
 * emit('demo.scenario', { scenarioId }) once this file is loaded.
 */

export type ScenarioId = 'escalate-tom' | 'rx-change-dev' | 'new-patient-omar'

export interface Scenario {
  id: ScenarioId
  label: string
  description: string
  /** PRD requirement IDs the scenario shows. */
  requirements: string[]
}

export const SCENARIOS: Scenario[] = [
  {
    id: 'escalate-tom',
    label: 'Tom L.’s task reaches day 5',
    description:
      'Moves forward night by night until Tom L.’s open task goes to the clinic manager.',
    requirements: ['J1-B2-b'],
  },
  {
    id: 'rx-change-dev',
    label: 'New prescription for Dev S.',
    description:
      'Sharesource (simulated) sends a prescription change. The engine resets his baseline, then one night runs.',
    requirements: ['J1-X-a'],
  },
  {
    id: 'new-patient-omar',
    label: 'New patient check for Omar F.',
    description:
      'Moves forward until Omar F. is flagged, using the tighter thresholds for his first 90 days.',
    requirements: ['J2-B2-a'],
  },
]

/** Most nights a scenario moves forward before it stops and says why. */
export const SCENARIO_MAX_NIGHTS = 14

export interface ScenarioResult {
  /** False when the scenario couldn't play out, e.g. the task was already closed. */
  ok: boolean
  /** One plain sentence for the presenter. */
  message: string
  nightsRun: number
}

function patientNamed(name: string): Patient | undefined {
  return getEngineData()
    .patients()
    .find((p) => p.name === name)
}

function liveTask(patientId: Id): Task | undefined {
  return useEngine.getState().tasks.find((t) => t.patientId === patientId && t.status !== 'closed')
}

function hasClosedTask(patientId: Id): boolean {
  return useEngine.getState().tasks.some((t) => t.patientId === patientId && t.status === 'closed')
}

function notScored(patient: Patient): string | undefined {
  const stopped = useEngine.getState().stopped[patient.id]
  if (stopped === 'exited')
    return `${patient.name} has left home PD, so the engine no longer scores them.`
  if (stopped === 'consent-withdrawn')
    return `${patient.name} withdrew consent, so the engine no longer scores them.`
  return undefined
}

const missing = (name: string): ScenarioResult => ({
  ok: false,
  message: `${name} isn’t in the demo data.`,
  nightsRun: 0,
})

/** Moves forward one night at a time until `done` is true or the cap is reached. */
function runUntil(done: () => boolean): number {
  let nights = 0
  while (!done() && nights < SCENARIO_MAX_NIGHTS) {
    useSimulation.getState().advanceOneNight()
    nights++
  }
  return nights
}

function escalateTom(): ScenarioResult {
  const tom = patientNamed('Tom L.')
  if (!tom) return missing('Tom L.')
  const stopped = notScored(tom)
  if (stopped) return { ok: false, message: stopped, nightsRun: 0 }
  if (liveTask(tom.id)?.status === 'escalated') {
    return { ok: false, message: 'Tom L.’s task is already with the clinic manager.', nightsRun: 0 }
  }

  const closedBefore = hasClosedTask(tom.id)
  const nightsRun = runUntil(() => {
    if (liveTask(tom.id)?.status === 'escalated') return true
    // The nurse closed his task before day 5, so there's nothing to escalate.
    return !liveTask(tom.id) && hasClosedTask(tom.id) && !closedBefore
  })
  if (liveTask(tom.id)?.status === 'escalated') {
    return { ok: true, message: 'Tom L.’s task went to the clinic manager.', nightsRun }
  }
  if (liveTask(tom.id)) {
    return {
      ok: false,
      message: `Tom L.’s task is still open after ${nightsRun} nights.`,
      nightsRun,
    }
  }
  return {
    ok: false,
    message: closedBefore
      ? 'The nurse already closed Tom L.’s task, so there is nothing to escalate.'
      : `Tom L. wasn’t flagged in ${nightsRun} nights.`,
    nightsRun,
  }
}

function rxChangeDev(): ScenarioResult {
  const dev = patientNamed('Dev S.')
  if (!dev) return missing('Dev S.')
  const stopped = notScored(dev)
  if (stopped) return { ok: false, message: stopped, nightsRun: 0 }

  const { date, day } = useSimulation.getState()
  emit('prescription.changed', {
    patientId: dev.id,
    prescriptionId: `${dev.prescription.id}-demo-day-${day}`,
    effectiveFrom: date,
  })
  useSimulation.getState().advanceOneNight()
  return {
    ok: true,
    message: 'Dev S.’s baseline now starts from his new prescription.',
    nightsRun: 1,
  }
}

function newPatientOmar(): ScenarioResult {
  const omar = patientNamed('Omar F.')
  if (!omar) return missing('Omar F.')
  const stopped = notScored(omar)
  if (stopped) return { ok: false, message: stopped, nightsRun: 0 }
  if (liveTask(omar.id)) {
    return { ok: false, message: 'Omar F. is already flagged, with an open task.', nightsRun: 0 }
  }

  const nightsRun = runUntil(() => liveTask(omar.id) !== undefined)
  return liveTask(omar.id)
    ? {
        ok: true,
        message: 'Omar F. was flagged, using the tighter thresholds for new patients.',
        nightsRun,
      }
    : { ok: false, message: `Omar F. wasn’t flagged in ${nightsRun} nights.`, nightsRun }
}

const runners: Record<ScenarioId, () => ScenarioResult> = {
  'escalate-tom': escalateTom,
  'rx-change-dev': rxChangeDev,
  'new-patient-omar': newPatientOmar,
}

export function isScenarioId(id: string): id is ScenarioId {
  return id in runners
}

export function runScenario(id: ScenarioId): ScenarioResult {
  return runners[id]()
}

on('demo.scenario', ({ scenarioId }) => {
  if (isScenarioId(scenarioId)) runScenario(scenarioId)
})
