import { Navigate, useRouterState } from '@tanstack/react-router'
import type { ReactNode } from 'react'
import { canAccessArea, getRole, type Area } from '@/contracts/roles'
import { canOpenPath } from './registry'
import { useSession } from './session'

/**
 * Wrap an area's layout in this. Anyone not signed in goes to the sign-in page,
 * and anyone signed in with another role goes back to their own home. Inside an
 * area, a module whose manifest doesn't list the role sends them home too, so a
 * deep link can't open a screen that isn't in that person's navigation.
 * (assigned to Grace, platform)
 */
export function RoleGate({ area, children }: { area: Area; children: ReactNode }) {
  const role = useSession((s) => s.role)
  const pathname = useRouterState({ select: (s) => s.location.pathname })
  if (!role) return <Navigate to="/" />
  if (!canAccessArea(role, area)) return <Navigate to={getRole(role).home} />
  if (!canOpenPath(role, pathname)) return <Navigate to={getRole(role).home} />
  return <>{children}</>
}
