import { create } from 'zustand'
import { createJSONStorage, persist } from 'zustand/middleware'
import type { Consent, Id, IsoDate } from '@/contracts/domain'
import { on } from '@/engine/events'
import { consents as seedConsents } from '@/mocks/seed'

/**
 * MYPD MOCK SERVER STATE (owner: Dylan). What the simulated systems remember
 * after a patient changes something: sharing choices (simulated Purview).
 *
 * Only the MyPD mock API handlers read and write this. Screens go through the
 * API, like they would with a real backend. Kept in sessionStorage so it
 * survives "Switch account", and cleared on 'demo.reset'.
 */
interface MyPDServerState {
  /** Sharing choices changed during the demo, by patient id. */
  consents: Record<Id, Consent>
}

const initial: MyPDServerState = { consents: {} }

export const useMyPDServer = create<MyPDServerState>()(
  persist(() => initial, {
    name: 'pd-demo-mypd',
    storage: createJSONStorage(() => sessionStorage),
  }),
)

on('demo.reset', () => useMyPDServer.setState(initial, true))

/** The patient's current sharing choices: any change in the demo, else the seed. */
export function currentConsent(patientId: Id): Consent | undefined {
  return (
    useMyPDServer.getState().consents[patientId] ??
    seedConsents.find((c) => c.patientId === patientId)
  )
}

export function saveConsent(
  patientId: Id,
  change: Partial<Pick<Consent, 'shareWithEngine' | 'shareWithCarePartner'>>,
  date: IsoDate,
): Consent | undefined {
  const now = currentConsent(patientId)
  if (!now) return undefined
  const next: Consent = { ...now, ...change, updatedOn: date }
  useMyPDServer.setState((s) => ({ consents: { ...s.consents, [patientId]: next } }))
  return next
}
