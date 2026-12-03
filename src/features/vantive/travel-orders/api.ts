import { z } from 'zod'
import { CarePartnerSchema, OrderLineSchema, OrderSchema, TripSchema } from '@/contracts/schemas'
import type { Id, IsoDate } from '@/contracts/domain'

/** One order line, with what the suggested quantity is based on. */
export const TravelLineSchema = OrderLineSchema.extend({
  /** Used per night, from the prescription. */
  perNight: z.number().int().nonnegative(),
})
export type TravelLine = z.infer<typeof TravelLineSchema>

/** One incoming travel order, as the Vantive console shows it (handlers.ts sends it). */
export const TravelOrderSchema = z.object({
  orderId: z.string().min(1),
  patientName: z.string().min(1),
  carePartner: CarePartnerSchema.nullable(),
  trip: TripSchema,
  order: OrderSchema,
  nights: z.number().int().nonnegative(),
  lines: z.array(TravelLineSchema),
  receivedOn: z.iso.date(),
  /** The nurse's approval. Null until the nurse approves the trip. */
  approval: z.object({ by: z.string().min(1), on: z.iso.date() }).nullable(),
  sentOn: z.iso.date().nullable(),
  /** The home delivery the trip would clash with, and where it moves to (P1, J3-B2-b). */
  homeDelivery: z.object({ on: z.iso.date(), movesTo: z.iso.date().nullable() }).nullable(),
})
export type TravelOrder = z.infer<typeof TravelOrderSchema>

export const TravelOrdersSchema = z.array(TravelOrderSchema)

/** ?state=loading, error or empty shows that version on purpose; sample fills in a demo order. */
export type TravelOrdersPreview = 'loading' | 'error' | 'empty' | 'sample'

export async function fetchTravelOrders(
  date: IsoDate,
  preview?: TravelOrdersPreview,
): Promise<TravelOrder[]> {
  const params = new URLSearchParams({ date })
  if (preview) params.set('state', preview)
  const res = await fetch(`/api/travel-club/orders?${params.toString()}`)
  if (!res.ok) throw new Error(`Travel orders failed with ${res.status}`)
  return TravelOrdersSchema.parse(await res.json())
}

export interface SendInput {
  orderId: Id
  quantities: Record<string, number>
  date: IsoDate
}

export async function sendTravelOrder({ orderId, ...body }: SendInput): Promise<TravelOrder> {
  const res = await fetch(`/api/travel-club/orders/${encodeURIComponent(orderId)}/send`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })
  if (!res.ok) throw new Error(`Sending failed with ${res.status}`)
  return TravelOrderSchema.parse(await res.json())
}
