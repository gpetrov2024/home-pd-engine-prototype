import type { Role } from '@/contracts/roles'

/**
 * Where /clinic sends someone once they sign in. The nurse and clinic manager
 * start their day on Today's calls, so they skip the clinic home page. The
 * transitional care nurse has no screens yet, so they stay on it.
 */
export function clinicLanding(role: Role | null): '/clinic/risk-list' | null {
  return role === 'pd-nurse' || role === 'clinic-manager' ? '/clinic/risk-list' : null
}
