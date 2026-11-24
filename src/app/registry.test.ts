import { findDuplicates, modules, modulesFor } from './registry'
import { ROLES } from '@/contracts/roles'

describe('module registry', () => {
  it('finds the area home modules', () => {
    expect(modules.length).toBeGreaterThanOrEqual(4)
  })

  it('has no two modules with the same id or path', () => {
    expect(findDuplicates()).toEqual([])
  })

  it('only lists real roles in manifests', () => {
    const roleIds = new Set(ROLES.map((r) => r.id))
    for (const m of modules) for (const r of m.roles) expect(roleIds.has(r)).toBe(true)
  })

  it('v1 view hides later-phase modules', () => {
    expect(modulesFor('presenter', 'v1').every((m) => m.phase === 'v1')).toBe(true)
  })
})
