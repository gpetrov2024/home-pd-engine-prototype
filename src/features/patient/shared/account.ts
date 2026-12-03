import type { Id } from '@/contracts/domain'
import { useSession } from '@/app/session'
import { useSimulation } from '@/engine/simulation'

/** Demo account ids (sign-in screen) to seeded patient ids. The care partner sees Maria G. */
export function patientIdForAccount(accountId: string | null): Id | null {
  if (!accountId) return null
  if (accountId === 'j-burnham') return 'p-maria'
  const first = accountId.split('-')[0]
  return first ? `p-${first}` : null
}

/** Who is signed in to MyPD, whose data they see, and the simulated date. */
export function useMyPDAccount() {
  const { role, accountId } = useSession()
  const today = useSimulation((s) => s.date)
  return {
    patientId: patientIdForAccount(accountId),
    isCarePartner: role === 'care-partner',
    today,
  }
}
