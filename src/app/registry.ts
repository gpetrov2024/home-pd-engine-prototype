import type { ModuleManifest } from '@/contracts/manifest'
import type { Role } from '@/contracts/roles'
import type { ReleaseView } from './session'

/**
 * MODULE REGISTRY (assigned to Grace, platform)
 *
 * Finds every `manifest.ts` under src/features automatically. To add a module
 * to the navigation, create a manifest in your own feature folder. You never
 * edit this file or a shared nav list.
 */

const files = import.meta.glob<{ default: ModuleManifest }>('../features/**/manifest.ts', {
  eager: true,
})

export const modules: ModuleManifest[] = Object.values(files)
  .map((file) => file.default)
  .sort((a, b) => (a.order ?? 100) - (b.order ?? 100))

export function modulesFor(role: Role, releaseView: ReleaseView = 'full'): ModuleManifest[] {
  return modules.filter(
    (m) =>
      (role === 'presenter' || m.roles.includes(role)) &&
      (releaseView === 'full' || m.phase === 'v1'),
  )
}

/** Fails fast if two modules claim the same id or path. Run in tests. */
export function findDuplicates(list: ModuleManifest[] = modules): string[] {
  const seen = new Set<string>()
  const dupes: string[] = []
  for (const m of list) {
    for (const key of [`id:${m.id}`, `path:${m.path}`]) {
      if (seen.has(key)) dupes.push(key)
      seen.add(key)
    }
  }
  return dupes
}

/**
 * The module that owns a path is the one with the longest matching path, so
 * /clinic/escalations belongs to Escalations, not to the clinic home at /clinic.
 * Paths no module claims (such as MyPD's "coming later" pages) stay open.
 */
export function canOpenPath(role: Role, pathname: string): boolean {
  if (role === 'presenter') return true
  const owner = modules
    .filter((m) => pathname === m.path || pathname.startsWith(`${m.path}/`))
    .sort((a, b) => b.path.length - a.path.length)[0]
  return !owner || owner.roles.includes(role)
}
