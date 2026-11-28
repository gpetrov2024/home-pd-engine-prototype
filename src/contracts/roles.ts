/**
 * ROLES AND AREAS (assigned to Grace, platform, with Davin)
 *
 * One platform, one fake sign-in. Each role lands in one area of the app.
 * Changing this file changes routing for everyone, so it needs platform review.
 */

export type Area = 'patient' | 'clinic' | 'vantive' | 'under-the-hood'

export type Role =
  | 'patient'
  | 'care-partner'
  | 'pd-nurse'
  | 'clinic-manager'
  | 'transitional-care'
  | 'vantive-supply-travel'
  | 'presenter'

export interface RoleDefinition {
  id: Role
  /** Shown on the "I am a..." picker. Wording owned by Dylan (copy). */
  label: string
  area: Area
  /** Where this role lands after sign-in. */
  home: string
}

export const ROLES: readonly RoleDefinition[] = [
  { id: 'patient', label: 'Patient', area: 'patient', home: '/patient' },
  { id: 'care-partner', label: 'Care partner', area: 'patient', home: '/patient' },
  { id: 'pd-nurse', label: 'Clinic PD nurse', area: 'clinic', home: '/clinic' },
  { id: 'clinic-manager', label: 'Clinic manager', area: 'clinic', home: '/clinic' },
  { id: 'transitional-care', label: 'Transitional care nurse', area: 'clinic', home: '/clinic' },
  {
    id: 'vantive-supply-travel',
    label: 'Vantive supply and travel',
    area: 'vantive',
    home: '/vantive',
  },
  { id: 'presenter', label: 'Presenter', area: 'under-the-hood', home: '/under-the-hood' },
] as const

export function getRole(id: Role): RoleDefinition {
  const role = ROLES.find((r) => r.id === id)
  if (!role) throw new Error(`Unknown role: ${id}`)
  return role
}

/** The presenter can open every area. Everyone else only their own. */
export function canAccessArea(role: Role, area: Area): boolean {
  return role === 'presenter' || getRole(role).area === area
}
