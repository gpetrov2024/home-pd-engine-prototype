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

// "Reset demo" in the presenter menu resets the clock. Each feature store
// should subscribe to 'demo.reset' the same way and clear its own state.
on('demo.reset', () => useSimulation.getState().reset())
