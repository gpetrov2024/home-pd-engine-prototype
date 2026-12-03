import { describe, expect, it } from 'vitest'
import { carePartnerLabel } from './text'

describe('care partner label', () => {
  it('shows the name and relationship', () => {
    expect(carePartnerLabel({ name: 'J. Burnham', relationship: 'Daughter' })).toBe(
      'J. Burnham, daughter',
    )
  })

  it('shows the relationship once when there is no separate name', () => {
    expect(carePartnerLabel({ name: 'Wife', relationship: 'Wife' })).toBe('Wife')
  })
})
