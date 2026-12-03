import { beforeEach, describe, expect, it } from 'vitest'
import { setEngineData } from '@/engine/data'
import { emit } from '@/engine/events'
import { useSimulation } from '@/engine/simulation'
import { useEngine } from '@/engine/store'
import { seedEngineData } from '@/mocks/seed'
import { currentConsent, saveConsent } from '../shared/server'

beforeEach(() => {
  setEngineData(seedEngineData)
  emit('demo.reset', {})
})

describe('consent settings', () => {
  it('saves a change and clears it on demo reset', () => {
    expect(currentConsent('p-maria')?.shareWithEngine).toBe(true)
    saveConsent('p-maria', { shareWithEngine: false }, '2026-03-02')
    expect(currentConsent('p-maria')).toMatchObject({
      shareWithEngine: false,
      shareWithCarePartner: true,
      updatedOn: '2026-03-02',
    })
    emit('demo.reset', {})
    expect(currentConsent('p-maria')?.shareWithEngine).toBe(true)
  })

  it('withdrawing consent takes the patient off the engine, so no flag is raised', () => {
    emit('consent.withdrawn', { patientId: 'p-maria', date: '2026-03-02' })
    useSimulation.getState().advanceOneNight()
    const { flags, scores, stopped } = useEngine.getState()
    expect(stopped['p-maria']).toBe('consent-withdrawn')
    expect(scores['p-maria']).toBeUndefined()
    expect(flags.map((f) => f.patientId)).not.toContain('p-maria')
  })
})
