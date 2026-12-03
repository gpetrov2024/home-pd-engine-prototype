import { z } from 'zod'
import { AddressSchema, OrderSchema, TripSchema } from '@/contracts/schemas'
import type { Address, Id, IsoDate } from '@/contracts/domain'

/** What the trip screen reads (handlers.ts sends it). */
export const TripPageSchema = z.object({
  patientName: z.string().min(1),
  nurseName: z.string().min(1),
  bagsPerNight: z.number().int().positive(),
  trips: z.array(TripSchema),
  /** Demo shortcut: the trip from docs/personas.md, if this patient has one. */
  demoTrip: z
    .object({
      label: z.string(),
      destination: AddressSchema,
      departOn: z.string(),
      returnOn: z.string(),
    })
    .nullable(),
})
export type TripPage = z.infer<typeof TripPageSchema>

export const TripRequestedSchema = z.object({ trip: TripSchema, order: OrderSchema })
export type TripRequested = z.infer<typeof TripRequestedSchema>

/** ?state=loading or error shows that version of the screen on purpose. */
export type TripPreview = 'loading' | 'error'

export async function fetchTripPage(patientId: Id, preview?: TripPreview): Promise<TripPage> {
  const params = new URLSearchParams({ patientId })
  if (preview) params.set('state', preview)
  const res = await fetch(`/api/mypd/trips?${params.toString()}`)
  if (!res.ok) throw new Error(`Trips failed with ${res.status}`)
  return TripPageSchema.parse(await res.json())
}

export interface TripInput {
  patientId: Id
  label: string
  destination: Address
  departOn: IsoDate
  returnOn: IsoDate
  date: IsoDate
}

export async function sendTripRequest(input: TripInput): Promise<TripRequested> {
  const res = await fetch('/api/mypd/trips', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input),
  })
  if (!res.ok) throw new Error(`Trip request failed with ${res.status}`)
  return TripRequestedSchema.parse(await res.json())
}
