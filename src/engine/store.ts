import { create } from 'zustand'
import { createJSONStorage, persist } from 'zustand/middleware'
import type { Flag, Id, IsoDate, Outcome, RiskScore, Task } from '@/contracts/domain'

/**
 * ENGINE STATE (owner: engine / Davin) — stands in for the Fabric tables and
 * the Dynamics 365 task list. The clinic reads it through the mock APIs (#28),
 * not by importing this file.
 *
 * Persisted in sessionStorage so state survives "Switch account". Cleared on
 * 'demo.reset' (wired in nightly.ts).
 */
export interface EngineState {
  /** Latest score per patient. */
  scores: Record<Id, RiskScore>
  flags: Flag[]
  tasks: Task[]
  outcomes: Outcome[]
  /** Patients the engine no longer scores: exited home PD or withdrew consent. */
  stopped: Record<Id, 'exited' | 'consent-withdrawn'>
  /** Baseline start set by a prescription change. */
  baselineFrom: Record<Id, IsoDate>
  /** Counter for readable, repeatable ids (flag-1, task-1, ...). */
  nextId: number
}

export const initialEngineState: EngineState = {
  scores: {},
  flags: [],
  tasks: [],
  outcomes: [],
  stopped: {},
  baselineFrom: {},
  nextId: 1,
}

export const useEngine = create<EngineState>()(
  persist(() => initialEngineState, {
    name: 'pd-demo-engine',
    storage: createJSONStorage(() => sessionStorage),
  }),
)

export function resetEngine(): void {
  useEngine.setState(initialEngineState, true)
}
