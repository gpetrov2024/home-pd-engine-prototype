import { describe, expect, it } from 'vitest'
import { canOpenPath } from './registry'

describe('module gating by role', () => {
  it('keeps a nurse out of the manager-only escalations', () => {
    expect(canOpenPath('pd-nurse', '/clinic/escalations')).toBe(false)
    expect(canOpenPath('clinic-manager', '/clinic/escalations')).toBe(true)
  })

  it('opens new patients and the call list to the transitional care nurse', () => {
    expect(canOpenPath('transitional-care', '/clinic/new-patients')).toBe(true)
    expect(canOpenPath('transitional-care', '/clinic/risk-list')).toBe(true)
    expect(canOpenPath('transitional-care', '/clinic/trips')).toBe(false)
  })

  it('matches the longest module path, not the area home', () => {
    expect(canOpenPath('transitional-care', '/clinic')).toBe(true)
    expect(canOpenPath('care-partner', '/patient/trip')).toBe(false)
  })

  it('leaves paths no module claims open, and lets the presenter in everywhere', () => {
    expect(canOpenPath('patient', '/patient/nights')).toBe(true)
    expect(canOpenPath('presenter', '/clinic/escalations')).toBe(true)
  })
})
