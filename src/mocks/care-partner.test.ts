import { beforeEach, describe, expect, it } from 'vitest'
import { emit } from '@/engine/events'
import { findPatient, riskRow } from './views'

beforeEach(() => emit('demo.reset', {}))

describe('carePartner.changed', () => {
  it('shows a care partner added in MyPD on the clinic side', () => {
    expect(findPatient('p-robert')?.carePartner).toBeUndefined()
    const carePartner = { name: 'A. Reyes', relationship: 'Son' }
    emit('carePartner.changed', { patientId: 'p-robert', carePartner, date: '2026-03-02' })
    expect(findPatient('p-robert')?.carePartner).toEqual(carePartner)
  })

  it('drops a removed care partner from the patient panel', () => {
    const maria = findPatient('p-maria')
    expect(maria?.carePartner?.name).toBe('J. Burnham')
    emit('carePartner.changed', { patientId: 'p-maria', carePartner: null, date: '2026-03-02' })
    const after = findPatient('p-maria')
    expect(after && riskRow(after).patient).not.toHaveProperty('carePartner')
  })

  it('goes back to the seed on demo reset', () => {
    emit('carePartner.changed', { patientId: 'p-maria', carePartner: null, date: '2026-03-02' })
    emit('demo.reset', {})
    expect(findPatient('p-maria')?.carePartner?.name).toBe('J. Burnham')
  })
})
