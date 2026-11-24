import { create } from 'zustand'
import { createJSONStorage, persist } from 'zustand/middleware'
import { on } from './events'

/**
 * SIMULATION CLOCK (owner: engine / Davin)
 *
 * Starter stub. The demo runs on a simulated "today" so the presenter can jump
 * ahead (e.g. to day 5 for an escalation). Davin builds the demo controls,
 * nightly scoring run and scenario triggers on top of this.
 *
 * Persisted in sessionStorage so state survives "Switch account".
 */

interface SimulationState {
  /** Days since the demo's start date. 0 = demo start. */
  day: number
  advanceDays: (n: number) => void
  reset: () => void
}

export const useSimulation = create<SimulationState>()(
  persist(
    (set) => ({
      day: 0,
      advanceDays: (n) => set((s) => ({ day: s.day + n })),
      reset: () => set({ day: 0 }),
    }),
    { name: 'pd-demo-simulation', storage: createJSONStorage(() => sessionStorage) },
  ),
)

// "Reset demo" in the presenter menu resets the clock. Each feature store
// should subscribe to 'demo.reset' the same way and clear its own state.
on('demo.reset', () => useSimulation.getState().reset())
