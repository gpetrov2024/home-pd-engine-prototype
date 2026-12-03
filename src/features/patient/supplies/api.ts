import { z } from 'zod'
import {
  AddressSchema,
  DeliveryWindowSchema,
  OrderLineSchema,
  OrderSchema,
  SupplyForecastSchema,
} from '@/contracts/schemas'
import type { DeliveryWindow, Id, IsoDate, Order } from '@/contracts/domain'

/** What the supplies screen reads (handlers.ts sends it). */
export const SuppliesSchema = z.object({
  patientName: z.string().min(1),
  carePartnerName: z.string().nullable(),
  supply: SupplyForecastSchema.nullable(),
  /** The suggested reorder, sized from the prescription. */
  suggested: z.array(OrderLineSchema),
  windows: z.array(DeliveryWindowSchema),
  pendingOrder: OrderSchema.nullable(),
  deliverTo: AddressSchema,
})
export type Supplies = z.infer<typeof SuppliesSchema>

/** ?state=loading, empty or error shows that version of the screen on purpose. */
export type SuppliesPreview = 'loading' | 'empty' | 'error'

export async function fetchSupplies(
  patientId: Id,
  asOf: IsoDate,
  preview?: SuppliesPreview,
): Promise<Supplies> {
  const params = new URLSearchParams({ patientId, asOf })
  if (preview) params.set('state', preview)
  const res = await fetch(`/api/mypd/supplies?${params.toString()}`)
  if (!res.ok) throw new Error(`Supplies failed with ${res.status}`)
  return SuppliesSchema.parse(await res.json())
}

export async function confirmReorder(
  patientId: Id,
  window: DeliveryWindow,
  date: IsoDate,
): Promise<Order> {
  const res = await fetch('/api/mypd/reorders', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ patientId, window, date }),
  })
  if (!res.ok) throw new Error(`Reorder failed with ${res.status}`)
  return OrderSchema.parse(await res.json())
}
