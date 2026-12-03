import { z } from 'zod'
import type { Id, IsoDate } from '@/contracts/domain'
import { TripSchema } from '@/contracts/schemas'

/** The clinic's trip approvals (simulated Dynamics 365), served by handlers.ts. */

export const TripApprovalSchema = z.object({
  tripId: z.string().min(1),
  patientId: z.string().min(1),
  orderId: z.string().min(1),
  approvedBy: z.string().optional(),
  approvedOn: z.iso.date().optional(),
})
export type TripApproval = z.infer<typeof TripApprovalSchema>

export const TripApprovalsSchema = z.object({ approvals: z.array(TripApprovalSchema) })

/** ?state=loading, empty or error shows that version of the page on purpose. */
export type TripsPreview = 'loading' | 'empty' | 'error'

async function read<T>(res: Response, schema: z.ZodType<T>, what: string): Promise<T> {
  if (!res.ok) throw new Error(`${what} failed with ${res.status}`)
  return schema.parse(await res.json())
}

export async function fetchTripApprovals(preview?: TripsPreview) {
  const q = preview ? `?state=${preview}` : ''
  return read(await fetch(`/api/clinic/trips${q}`), TripApprovalsSchema, 'Trip approvals')
}

/** The trip itself, from the MyPD trip service (Global Travel Club, simulated). */
export async function fetchTrip(tripId: Id) {
  return read(await fetch(`/api/trips/${tripId}`), TripSchema, 'Trip')
}

export async function approveTrip(tripId: Id, approvedBy: Id, date: IsoDate) {
  const res = await fetch(`/api/clinic/trips/${tripId}/approve`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ approvedBy, date }),
  })
  return read(res, TripApprovalSchema, 'Trip approval')
}
