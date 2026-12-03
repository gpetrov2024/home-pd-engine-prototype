import { create } from 'zustand'
import { createJSONStorage, persist } from 'zustand/middleware'
import type { EventMap, EventName } from '@/contracts/events'
import type { Flag, Id, RiskScore, SimClock } from '@/contracts/domain'
import { on } from '@/engine/events'
import type { ScenarioId, ScenarioResult } from '@/engine/scenarios'
import type { Directory } from './api'
import { formatDay, nameList, plural, type SystemKey } from './content'

/**
 * WHAT JUST HAPPENED (owner: Davin, issue #40)
 *
 * Records the events the simulated systems send while the presenter moves the
 * clock or runs a scenario, then turns them into numbered steps, one per system.
 * The last run is kept in sessionStorage (it survives "Switch account") and
 * cleared on 'demo.reset'.
 */

export type TraceEvent = { [K in EventName]: { name: K; payload: EventMap[K] } }[EventName]

const TRACED: EventName[] = [
  'sim.day.advanced',
  'night.recorded',
  'score.computed',
  'flag.raised',
  'task.escalated',
  'task.closed',
  'prescription.changed',
  'consent.withdrawn',
  'patient.exited',
]

export interface Run {
  id: number
  scenario: { id: ScenarioId; label: string; result: ScenarioResult } | null
  from: SimClock
  to: SimClock
  events: TraceEvent[]
}

interface TraceState {
  lastRun: Run | null
  runCount: number
}

const initial: TraceState = { lastRun: null, runCount: 0 }

export const useTrace = create<TraceState>()(
  persist(() => initial, {
    name: 'pd-demo-under-the-hood',
    storage: createJSONStorage(() => sessionStorage),
  }),
)

on('demo.reset', () => useTrace.setState(initial, true))

function listen<K extends EventName>(name: K, events: TraceEvent[]): () => void {
  return on(name, (payload) => events.push({ name, payload } as TraceEvent))
}

/**
 * Runs `action` (which moves the clock or runs a scenario) and records every
 * event it sends. Events are sent synchronously, so nothing is missed.
 */
export function capture<T>(
  action: () => T,
  clock: () => SimClock,
  scenario?: (result: T) => Run['scenario'],
): T {
  const events: TraceEvent[] = []
  const from = clock()
  const offs = TRACED.map((name) => listen(name, events))
  let result: T
  try {
    result = action()
  } finally {
    offs.forEach((off) => off())
  }
  const id = useTrace.getState().runCount + 1
  useTrace.setState({
    runCount: id,
    lastRun: { id, scenario: scenario?.(result) ?? null, from, to: clock(), events },
  })
  return result
}

// ---- From events to steps ----

export interface Step {
  system: SystemKey
  text: string
  /** The event names (or call) behind the step, shown in code style. */
  events: string
}

/** What the engine knows after the run: flags and scores, to explain each step. */
export interface EngineView {
  flags: Flag[]
  scores: Record<Id, RiskScore>
}

function ofType<K extends EventName>(events: TraceEvent[], name: K): EventMap[K][] {
  return events.filter((e) => e.name === name).map((e) => e.payload as EventMap[K])
}

const unique = <T>(items: T[]) => [...new Set(items)]

export function buildSteps(run: Run, directory: Directory, engine: EngineView): Step[] {
  const nameOf = (id: Id) => directory.patients.find((p) => p.id === id)?.name ?? 'A patient'
  const staffName = (id: Id | undefined, fallback: string) =>
    directory.staff.find((s) => s.id === id)?.name ?? fallback

  const nightsRun = ofType(run.events, 'sim.day.advanced').length
  const nightPatients = unique(ofType(run.events, 'night.recorded').map((e) => e.patientId))
  const scored = unique(ofType(run.events, 'score.computed').map((e) => e.patientId))
  const rxChanges = ofType(run.events, 'prescription.changed')
  const raised = ofType(run.events, 'flag.raised')
  const escalated = ofType(run.events, 'task.escalated')

  const flags = raised
    .map((e) => engine.flags.find((f) => f.id === e.flagId))
    .filter((f): f is Flag => f !== undefined)
  const flaggedNames = raised.map((e) => nameOf(e.patientId))
  const nurse = staffName(
    flags[0]?.nurseId,
    directory.staff.find((s) => s.role === 'pd-nurse')?.name ?? 'The nurse',
  )
  const over = nightsRun > 1 ? ` over ${plural(nightsRun, 'night')}` : ''

  const steps: Step[] = []

  // 1. Sharesource: nights and prescription changes
  const sent: string[] = []
  if (nightPatients.length > 0) {
    sent.push(`sent cycler data for ${plural(nightPatients.length, 'patient')}${over}`)
  }
  for (const rx of rxChanges) {
    sent.push(
      `sent a new prescription for ${nameOf(rx.patientId)}, from ${formatDay(rx.effectiveFrom)}`,
    )
  }
  if (sent.length > 0) {
    steps.push({
      system: 'sharesource',
      text: `Sharesource (simulated) ${sent.join(', and ')}.`,
      events: [
        nightPatients.length > 0 && 'night.recorded',
        rxChanges.length > 0 && 'prescription.changed',
      ]
        .filter(Boolean)
        .join(', '),
    })
  } else if (nightsRun > 0) {
    steps.push({
      system: 'sharesource',
      text: 'Sharesource (simulated) had no new cycler nights to send. The demo’s made-up nights have run out.',
      events: 'night.recorded, none sent',
    })
  }

  if (nightsRun === 0 && rxChanges.length === 0) return steps

  // 2. Fabric
  steps.push({
    system: 'fabric',
    text: 'Fabric (simulated) mirrored the data, read-only, for the engine to use.',
    events: 'GET /api/fabric/patients',
  })

  // 3. Azure ML: scores, flags, baseline resets, new-patient thresholds
  const ml: string[] = []
  if (scored.length > 0) {
    const flagged =
      flags.length === 1
        ? ` and flagged ${flaggedNames[0]}, with ${plural(flags[0]?.reasons.length ?? 0, 'reason')}`
        : flags.length > 1
          ? ` and flagged ${nameList(flaggedNames)}`
          : ''
    ml.push(`Azure ML (simulated) scored ${plural(scored.length, 'patient')}${flagged}.`)
    if (flags.length === 0) ml.push('No one needed a new flag.')
  }
  for (const rx of rxChanges) {
    ml.push(
      `It restarted ${nameOf(rx.patientId)}’s baseline from ${formatDay(rx.effectiveFrom)}, so the change isn’t read as a decline.`,
    )
  }
  const newPatients = flags.filter((f) => engine.scores[f.patientId]?.newPatientThresholds)
  if (newPatients.length === 1 && newPatients[0]) {
    ml.push(
      `${nameOf(newPatients[0].patientId)} is a new patient, so the tighter thresholds for the first 90 days applied.`,
    )
  } else if (newPatients.length > 1) {
    ml.push(
      `${newPatients.length} of them are new patients, so the tighter thresholds for the first 90 days applied.`,
    )
  }
  if (ml.length > 0) {
    steps.push({
      system: 'azure-ml',
      text: ml.join(' '),
      events: [
        scored.length > 0 && 'score.computed',
        flags.length > 0 && 'flag.raised',
        rxChanges.length > 0 && 'baseline reset',
      ]
        .filter(Boolean)
        .join(', '),
    })
  }

  // 4 to 6. Task, notice and the nurse's decision
  if (flags.length > 0) {
    steps.push({
      system: 'dynamics',
      text: `Dynamics 365 (simulated) gave ${nurse} ${flags.length === 1 ? 'a task' : `${flags.length} tasks`} for ${nameList(flaggedNames)}, with a 5-day clock.`,
      events: 'flag.raised',
    })
    steps.push({
      system: 'teams',
      text: `Teams (simulated) sent ${nurse} a morning notice about ${plural(flags.length, 'new flag')}.`,
      events: 'flag.raised',
    })
    steps.push({
      system: 'nurse',
      text: `${nurse} will call ${flaggedNames[0]} first. The nurse decides what to do next.`,
      events: 'task.closed, once the call is logged',
    })
  }

  // Escalations after day 5
  if (escalated.length > 0) {
    const manager = staffName(escalated[0]?.escalatedTo, 'The clinic manager')
    const names = unique(escalated.map((e) => nameOf(e.patientId)))
    steps.push({
      system: 'manager',
      text: `Dynamics 365 (simulated) moved ${escalated.length === 1 ? 'the task' : `${escalated.length} tasks`} for ${nameList(names, 10)} to ${manager}, clinic manager, after 5 days with no logged call.`,
      events: 'task.escalated',
    })
  }

  return steps
}

/** One line on what the presenter just did, above the steps. */
export function summary(run: Run): string {
  const nights = ofType(run.events, 'sim.day.advanced').length
  const moved =
    nights === 0
      ? 'The clock didn’t move.'
      : nights === 1
        ? `You moved the clock to ${formatDay(run.to.date)}. One night ran through the systems.`
        : `The clock moved to ${formatDay(run.to.date)}. ${plural(nights, 'night')} ran through the systems.`
  if (!run.scenario) return moved
  return `${run.scenario.label}: ${run.scenario.result.message} ${moved}`
}
