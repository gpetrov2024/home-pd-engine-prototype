import { beforeEach, describe, expect, it } from 'vitest'
import { setEngineData } from '@/engine/data'
import { emit, on } from '@/engine/events'
import { seedEngineData } from '@/mocks/seed'
import { currentCarePartner, currentConsent, saveCarePartner } from '../shared/server'
import { carePartnerWithRelationship, checkCarePartner, NAME_MAX, savedMessage } from './content'

beforeEach(() => {
  setEngineData(seedEngineData)
  emit('demo.reset', {})
})

describe('care partner store', () => {
  it('starts from the seed care partner', () => {
    expect(currentCarePartner('p-maria')).toEqual({ name: 'J. Burnham', relationship: 'Daughter' })
  })

  it('removing the care partner turns off sharing with them', () => {
    saveCarePartner('p-maria', null, '2026-03-02')
    expect(currentCarePartner('p-maria')).toBeUndefined()
    expect(currentConsent('p-maria')?.shareWithCarePartner).toBe(false)
  })

  it('adding a care partner turns sharing with them on', () => {
    saveCarePartner('p-maria', null, '2026-03-02')
    saveCarePartner('p-maria', { name: 'Ana', relationship: 'Friend' }, '2026-03-03')
    expect(currentCarePartner('p-maria')).toEqual({ name: 'Ana', relationship: 'Friend' })
    expect(currentConsent('p-maria')).toMatchObject({
      shareWithCarePartner: true,
      updatedOn: '2026-03-03',
    })
  })

  it('clears changes on demo reset', () => {
    saveCarePartner('p-maria', null, '2026-03-02')
    emit('demo.reset', {})
    expect(currentCarePartner('p-maria')?.name).toBe('J. Burnham')
  })

  it('ignores an unknown patient', () => {
    expect(saveCarePartner('p-nobody', null, '2026-03-02')).toBeUndefined()
  })
})

describe('care partner form check', () => {
  it('asks for both fields', () => {
    const { errors, carePartner } = checkCarePartner({ name: '  ', relationship: '' })
    expect(carePartner).toBeUndefined()
    expect(errors.name).toBeDefined()
    expect(errors.relationship).toBeDefined()
  })

  it('rejects a name that is too long', () => {
    expect(
      checkCarePartner({ name: 'a'.repeat(NAME_MAX + 1), relationship: 'Son' }).errors.name,
    ).toBeDefined()
  })

  it('trims and capitalizes the relationship', () => {
    expect(checkCarePartner({ name: ' Ana ', relationship: ' friend' }).carePartner).toEqual({
      name: 'Ana',
      relationship: 'Friend',
    })
  })
})

describe('care partner text', () => {
  it('names the relationship once', () => {
    expect(carePartnerWithRelationship({ name: 'J. Burnham', relationship: 'Daughter' })).toBe(
      'J. Burnham, your daughter',
    )
    expect(carePartnerWithRelationship({ name: 'Wife', relationship: 'Wife' })).toBe('Your wife')
  })

  it('says what changed after a save', () => {
    const cp = { name: 'Ana', relationship: 'Friend' }
    expect(savedMessage('added', cp)).toMatch(/^Ana is your care partner now/)
    expect(savedMessage('removed', cp)).toMatch(/^Ana is no longer your care partner/)
  })
})

describe('telling the other areas', () => {
  it('announces a change so the clinic can show it', () => {
    const heard: unknown[] = []
    const off = on('carePartner.changed', (payload) => heard.push(payload))
    saveCarePartner('p-maria', null, '2026-03-02')
    off()
    expect(heard).toEqual([{ patientId: 'p-maria', carePartner: null, date: '2026-03-02' }])
  })
})
