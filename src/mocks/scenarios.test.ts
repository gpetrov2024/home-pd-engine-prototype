import { beforeEach, describe, expect, it } from 'vitest'
import { emit } from '@/engine/events'
import { runScenario } from '@/engine/scenarios'
import { useSimulation } from '@/engine/simulation'
import { useEngine } from '@/engine/store'
import { patientId } from '@/mocks/seed'
import './views' // plugs the seed data into the engine

// The demo scenarios (#40) played against Dylan's seed story.

beforeEach(() => emit('demo.reset', {}))

const tom = patientId('tom')
const dev = patientId('dev')
const omar = patientId('omar')

const liveTask = (id: string) =>
  useEngine.getState().tasks.find((t) => t.patientId === id && t.status !== 'closed')

describe('demo scenarios', () => {
  it('moves forward until Tom L.’s task escalates to the clinic manager', () => {
    const result = runScenario('escalate-tom')
    expect(result.ok).toBe(true)
    expect(liveTask(tom)?.status).toBe('escalated')
    expect(useSimulation.getState().day).toBe(result.nightsRun)

    const again = runScenario('escalate-tom')
    expect(again).toMatchObject({ ok: false, nightsRun: 0 })
  })

  it('resets Dev S.’s baseline from today, then runs one night', () => {
    useSimulation.getState().advanceDays(2)
    const result = runScenario('rx-change-dev')
    expect(result).toMatchObject({ ok: true, nightsRun: 1 })
    expect(useEngine.getState().baselineFrom[dev]).toBe('2026-03-04')
    expect(useEngine.getState().scores[dev]?.baselineFrom).toBe('2026-03-04')
  })

  it('flags Omar F. with the tighter thresholds for new patients', () => {
    const result = runScenario('new-patient-omar')
    expect(result.ok).toBe(true)
    expect(liveTask(omar)).toBeDefined()
    expect(useEngine.getState().scores[omar]?.newPatientThresholds).toBe(true)
  })

  it('says why when a patient is no longer scored', () => {
    emit('consent.withdrawn', { patientId: omar, date: useSimulation.getState().date })
    const result = runScenario('new-patient-omar')
    expect(result).toMatchObject({ ok: false, nightsRun: 0 })
    expect(result.message).toContain('withdrew consent')
  })
})
