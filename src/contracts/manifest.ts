import type { LucideIcon } from 'lucide-react'
import type { Role } from './roles'

/**
 * MODULE MANIFEST (assigned to Grace, platform)
 *
 * Every feature module ships a `manifest.ts` that default-exports one of these.
 * The app shell finds them automatically (see src/app/registry.ts), so there is
 * no shared navigation file for anyone to edit.
 */

/** Release phase from the PRD. Shown only when the presenter turns on phase labels. */
export type Phase = 'v1' | 'phase2' | 'phase3'

export type Owner = 'grace' | 'theo' | 'dylan' | 'davin'

export interface ModuleManifest {
  /** Unique, kebab-case, e.g. "clinic-risk-list". */
  id: string
  /** Navigation label. */
  label: string
  /** Lucide icon shown next to the label in the app shell's navigation. */
  icon?: LucideIcon
  /** Route path for the module's main screen, e.g. "/clinic/risk-list". */
  path: string
  /** Which signed-in roles see this module in their navigation. */
  roles: Role[]
  phase: Phase
  owner: Owner
  /** PRD requirement IDs this module delivers, e.g. ["J1-B1"]. Used by docs/trace.md. */
  requirements?: string[]
  /** Order within the role's navigation (lower first). */
  order?: number
  /** Feature still needs a compliance review (e.g. home visits). Shown with phase labels. */
  complianceReview?: boolean
}

export function defineModule(manifest: ModuleManifest): ModuleManifest {
  return manifest
}
