import { z } from 'zod'
import {
  CarePartnerSchema,
  OrderLineSchema,
  OrderSchema,
  OrderStatusSchema,
  TripSchema,
} from '@/contracts/schemas'
import type { Id, IsoDate } from '@/contracts/domain'

/** One order line, with what the suggested quantity is based on. */
export const ConsoleLineSchema = OrderLineSchema.extend({
  /** Used per night, from the prescription. */
  perNight: z.number().int().nonnegative(),
})
export type ConsoleLine = z.infer<typeof ConsoleLineSchema>

/** One incoming order, travel or reorder, as the Vantive console shows it (handlers.ts sends it). */
export const ConsoleOrderSchema = z.object({
  orderId: z.string().min(1),
  kind: z.enum(['travel', 'reorder']),
  patientName: z.string().min(1),
  carePartner: CarePartnerSchema.nullable(),
  /** Travel orders only. */
  trip: TripSchema.nullable(),
  order: OrderSchema,
  /** Nights the order covers: the trip, or a month of home treatments. */
  nights: z.number().int().nonnegative(),
  lines: z.array(ConsoleLineSchema),
  receivedOn: z.iso.date(),
  /** The nurse's approval. Travel orders wait for it; reorders don't need it. */
  needsApproval: z.boolean(),
  approval: z.object({ by: z.string().min(1), on: z.iso.date() }).nullable(),
  sentOn: z.iso.date().nullable(),
  /** Simulated Pinpoint Delivery. Dates are set once the order is sent. */
  delivery: z.object({
    status: OrderStatusSchema,
    shippedOn: z.iso.date().nullable(),
    outOn: z.iso.date(),
  }),
  /** The home delivery the trip would clash with, and where it moves to (P1, J3-B2-b). */
  homeDelivery: z.object({ on: z.iso.date(), movesTo: z.iso.date().nullable() }).nullable(),
})
export type ConsoleOrder = z.infer<typeof ConsoleOrderSchema>

export const ConsoleOrdersSchema = z.array(ConsoleOrderSchema)

export const ORDERS_URL = '/api/vantive/orders'

/** ?state=loading, error or empty shows that version on purpose; sample fills in a demo travel order. */
export type OrdersPreview = 'loading' | 'error' | 'empty' | 'sample'

export async function fetchOrders(date: IsoDate, preview?: OrdersPreview): Promise<ConsoleOrder[]> {
  const params = new URLSearchParams({ date })
  if (preview) params.set('state', preview)
  const res = await fetch(`${ORDERS_URL}?${params.toString()}`)
  if (!res.ok) throw new Error(`Orders failed with ${res.status}`)
  return ConsoleOrdersSchema.parse(await res.json())
}

export interface SendInput {
  orderId: Id
  quantities: Record<string, number>
  date: IsoDate
}

export async function sendOrder({ orderId, ...body }: SendInput): Promise<ConsoleOrder> {
  const res = await fetch(`${ORDERS_URL}/${encodeURIComponent(orderId)}/send`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })
  if (!res.ok) throw new Error(`Sending failed with ${res.status}`)
  return ConsoleOrderSchema.parse(await res.json())
}
