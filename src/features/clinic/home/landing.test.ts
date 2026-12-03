import { describe, expect, it } from 'vitest'
import { clinicLanding } from './landing'

describe('clinicLanding', () => {
  it('sends the nurse and clinic manager to Today’s calls', () => {
    expect(clinicLanding('pd-nurse')).toBe('/clinic/risk-list')
    expect(clinicLanding('clinic-manager')).toBe('/clinic/risk-list')
  })

  it('keeps the transitional care nurse, and anyone signed out, on the clinic home', () => {
    expect(clinicLanding('transitional-care')).toBeNull()
    expect(clinicLanding(null)).toBeNull()
  })
})
