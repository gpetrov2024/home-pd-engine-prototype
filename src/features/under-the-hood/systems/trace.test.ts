import { beforeEach, describe, expect, it } from 'vitest'
import { emit } from '@/engine/events'
import { runScenario, SCENARIOS } from '@/engine/scenarios'
import { useSimulation } from '@/engine/simulation'
import { useEngine } from '@/engine/store'
import { allPatients, allStaff } from '@/mocks/views'
import type { Directory } from './api'
import { buildSteps, capture, summary, useTrace } from './trace'

// What just happened (#40): events from a run become numbered steps.

const clock = () => {
  const { day, date } = useSimulation.getState()
  return { day, date }
}

const directory: Directory = {
  clock: clock(),
  staff: allStaff(),
  patients: allPatients().map((p) => ({
    id: p.id,
    name: p.name,
    carePartnerName: p.carePartner?.name ?? null,
  })),
}

const steps = () => {
  const run = useTrace.getState().lastRun
  if (!run) throw new Error('no run recorded')
  const { flags, scores } = useEngine.getState()
  return buildSteps(run, directory, { flags, scores })
}

beforeEach(() => emit('demo.reset', {}))

describe('under the hood steps', () => {
  it('one night goes through the six systems, naming who was flagged', () => {
    capture(() => useSimulation.getState().advanceOneNight(), clock)
    const result = steps()
    expect(result.map((s) => s.system)).toEqual([
      'sharesource',
      'fabric',
      'azure-ml',
      'dynamics',
      'teams',
      'nurse',
    ])
    expect(result[0]?.text).toContain(`cycler data for ${directory.patients.length} patients`)
    expect(result[2]?.text).toContain('Maria G.')
    expect(result[5]?.text).toContain('J. Alvarez')
    expect(summary(useTrace.getState().lastRun!)).toContain('Tue, Mar 3')
  })

  it('a prescription change shows the baseline reset', () => {
    const scenario = SCENARIOS.find((s) => s.id === 'rx-change-dev')!
    capture(
      () => runScenario(scenario.id),
      clock,
      (result) => ({ id: scenario.id, label: scenario.label, result }),
    )
    const result = steps()
    expect(result[0]?.text).toContain('new prescription for Dev S.')
    expect(result.find((s) => s.system === 'azure-ml')?.text).toContain(
      'restarted Dev S.’s baseline',
    )
  })

  it('an escalation lights up the clinic manager', () => {
    const scenario = SCENARIOS.find((s) => s.id === 'escalate-tom')!
    capture(
      () => runScenario(scenario.id),
      clock,
      (result) => ({ id: scenario.id, label: scenario.label, result }),
    )
    const manager = steps().find((s) => s.system === 'manager')
    expect(manager?.text).toContain('Tom L.')
    expect(manager?.text).toContain('L. Li')
  })

  it('past the last seeded night, says there was nothing new to send', () => {
    useSimulation.getState().advanceDays(20)
    capture(() => useSimulation.getState().advanceOneNight(), clock)
    expect(steps()[0]?.text).toContain('no new cycler nights')
  })

  it('reset clears the last run', () => {
    capture(() => useSimulation.getState().advanceOneNight(), clock)
    emit('demo.reset', {})
    expect(useTrace.getState().lastRun).toBeNull()
  })
})
