import { create } from 'zustand'
import { createJSONStorage, persist } from 'zustand/middleware'
import type { Id, IsoDate } from '@/contracts/domain'
import { on } from '@/engine/events'

/**
 * CLINIC TRIP APPROVALS (owner: Theo). Stands in for the nurse's trip queue in
 * Dynamics 365 (simulated). It listens for 'trip.requested' from MyPD from the
 * moment the app starts (handlers.ts is loaded eagerly), so a request made on
 * the patient side is waiting when the nurse signs in.
 *
 * Only handlers.ts reads and writes this. Screens go through the mock API.
 * Kept in sessionStorage so it survives "Switch account", cleared on 'demo.reset'.
 */
export interface TripApprovalRecord {
  tripId: Id
  patientId: Id
  orderId: Id
  approvedBy?: Id
  approvedOn?: IsoDate
}

interface TripApprovalsState {
  /** In the order the requests arrived. */
  requests: TripApprovalRecord[]
}

const initial: TripApprovalsState = { requests: [] }

export const useTripApprovals = create<TripApprovalsState>()(
  persist(() => initial, {
    name: 'pd-demo-clinic-trips',
    storage: createJSONStorage(() => sessionStorage),
  }),
)

on('demo.reset', () => useTripApprovals.setState(initial, true))

on('trip.requested', ({ tripId, patientId, orderId }) => {
  const { requests } = useTripApprovals.getState()
  if (requests.some((r) => r.tripId === tripId)) return
  useTripApprovals.setState({ requests: [...requests, { tripId, patientId, orderId }] })
})

export function approveTripRecord(tripId: Id, approvedBy: Id, date: IsoDate) {
  const { requests } = useTripApprovals.getState()
  const found = requests.find((r) => r.tripId === tripId)
  if (!found) return undefined
  const next: TripApprovalRecord = { ...found, approvedBy, approvedOn: date }
  useTripApprovals.setState({ requests: requests.map((r) => (r.tripId === tripId ? next : r)) })
  return next
}
