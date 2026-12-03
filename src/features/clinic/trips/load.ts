import type { IsoDate, Trip } from '@/contracts/domain'
import { fetchPatientDetail } from '@/mocks/api'
import { fetchTrip, fetchTripApprovals, type TripApproval, type TripsPreview } from './api'

/** One trip request as the nurse sees it (J3-X-a). */
export interface TripItem {
  approval: TripApproval
  /** null if the patient record couldn't be found. */
  patientName: string | null
  /** null if the trip details couldn't be loaded. */
  trip: Trip | null
}

export interface TripsData {
  /** The simulated date, for the approval. null when there are no trips. */
  today: IsoDate | null
  /** Waiting for approval, oldest request first. */
  waiting: TripItem[]
  /** Approved, most recent first. */
  approved: TripItem[]
}

export async function loadTrips(preview?: TripsPreview): Promise<TripsData> {
  const { approvals } = await fetchTripApprovals(preview)
  let today: IsoDate | null = null
  const items = await Promise.all(
    approvals.map(async (approval): Promise<TripItem> => {
      const [trip, patient] = await Promise.allSettled([
        fetchTrip(approval.tripId),
        fetchPatientDetail(approval.patientId),
      ])
      if (patient.status === 'fulfilled') today = patient.value.clock.date
      return {
        approval,
        patientName: patient.status === 'fulfilled' ? patient.value.row.patient.name : null,
        trip: trip.status === 'fulfilled' ? trip.value : null,
      }
    }),
  )
  const waiting = items.filter((item) => !item.approval.approvedOn)
  const approved = items.filter((item) => item.approval.approvedOn).reverse()
  return { today, waiting, approved }
}
