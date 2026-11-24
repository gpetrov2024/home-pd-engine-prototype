import { canAccessArea, ROLES } from './roles'

describe('roles', () => {
  it('every role lands inside its own area', () => {
    for (const r of ROLES) expect(r.home.startsWith(`/${r.area}`)).toBe(true)
  })

  it('keeps patients out of the clinic, but lets the presenter in everywhere', () => {
    expect(canAccessArea('patient', 'clinic')).toBe(false)
    expect(canAccessArea('presenter', 'clinic')).toBe(true)
  })
})
