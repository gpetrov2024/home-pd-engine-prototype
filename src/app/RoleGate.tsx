import { Navigate } from '@tanstack/react-router'
import type { ReactNode } from 'react'
import { canAccessArea, getRole, type Area } from '@/contracts/roles'
import { useSession } from './session'

/**
 * Wrap an area's layout in this. Anyone not signed in goes to the sign-in page,
 * and anyone signed in with another role goes back to their own home.
 * (assigned to Grace, platform)
 */
export function RoleGate({ area, children }: { area: Area; children: ReactNode }) {
  const role = useSession((s) => s.role)
  if (!role) return <Navigate to="/" />
  if (!canAccessArea(role, area)) return <Navigate to={getRole(role).home} />
  return <>{children}</>
}
