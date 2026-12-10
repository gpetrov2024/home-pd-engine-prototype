import { create } from 'zustand'
import { createJSONStorage, persist } from 'zustand/middleware'
import type { IsoDate } from '@/contracts/domain'
import { clockForDay } from './clock'
import { emit, on } from './events'
import { startEngine } from './nightly'

/**
 * SIMULATION CLOCK (owner: engine / Davin)
 *
 * The demo runs on a simulated "today" so the presenter can move forward one
 * night at a time. Each night sends 'sim.day.advanced', and the engine runs
 * the nightly chain (src/engine/nightly.ts).
 *
 * Persisted in sessionStorage so state survives "Switch account".
 */

interface SimulationState {
  /** Days since the demo's start date. 0 = demo start. */
  day: number
  /** The simulated date for `day`. */
  date: IsoDate
  /** Move forward one night: scores every patient and raises any flags. */
  advanceOneNight: () => void
  /** Runs `n` nights one after another, e.g. to jump to a day-5 escalation. */
  advanceDays: (n: number) => void
  reset: () => void
}

export const useSimulation = create<SimulationState>()(
  persist(
    (set, get) => ({
      ...clockForDay(0),
      advanceOneNight: () => {
        const clock = clockForDay(get().day + 1)
        set(clock)
        emit('sim.day.advanced', clock)
      },
      advanceDays: (n) => {
        for (let i = 0; i < n; i++) get().advanceOneNight()
      },
      reset: () => set(clockForDay(0)),
    }),
    { name: 'pd-demo-simulation', storage: createJSONStorage(() => sessionStorage) },
  ),
)

// The engine listens from app start (src/main.tsx imports this file).
startEngine()

/**
 * The demo opens after the first overnight run, the way a nurse finds the list
 * at 6 AM, so no screen starts on "No risk scores yet". Called once the mock
 * APIs and their stores are loaded (src/main.tsx), so every listener hears the
 * night. Does nothing if this tab has already moved past the first day.
 */
export function seedFirstNight(): void {
  if (useSimulation.getState().day === 0) useSimulation.getState().advanceOneNight()
}

// 'demo.reset' puts the clock back to day 0. Each feature store subscribes the
// same way and clears its own state.
on('demo.reset', () => useSimulation.getState().reset())

/**
 * What the presenter's "Reset demo" buttons do: clear everything, then run the
 * first night again so the demo reopens where it starts, not on empty screens.
 * `emit` is synchronous, so every store has cleared before the night runs.
 */
export function resetDemo(): void {
  emit('demo.reset', {})
  seedFirstNight()
}
