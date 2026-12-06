import { describe, expect, it } from 'vitest'
import { carePartnerLabel, savedText } from './text'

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

describe('saved message', () => {
  it('ends with one period after a name with an initial', () => {
    expect(savedText('logged', 'Maria G.')).toBe('Contact logged for Maria G. The task is closed.')
  })

  it('adds the period after a name without one', () => {
    expect(savedText('logged', 'Maria')).toBe('Contact logged for Maria. The task is closed.')
  })

  it('says the dismissed patient is off the list', () => {
    expect(savedText('dismissed', 'Robert K.')).toBe(
      'Robert K. is marked as not at risk and is off today’s list. The task is closed.',
    )
  })

  it('says the exited patient is off the lists and no longer scored', () => {
    expect(savedText('exited', 'Tom L.')).toBe(
      'Exit recorded for Tom L. They’re off your lists and no longer scored.',
    )
  })
})
