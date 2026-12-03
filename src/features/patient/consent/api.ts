import { z } from 'zod'
import { CarePartnerSchema, ConsentSchema } from '@/contracts/schemas'
import type { Id, IsoDate } from '@/contracts/domain'

/** What the sharing screen reads (handlers.ts sends it). */
export const SharingSchema = z.object({
  patientName: z.string().min(1),
  carePartner: CarePartnerSchema.nullable(),
  consent: ConsentSchema,
  careTeamPhone: z.string().min(1),
})
export type Sharing = z.infer<typeof SharingSchema>

export type SharingChange = { shareWithEngine?: boolean; shareWithCarePartner?: boolean }

/** ?state=loading or error shows that version of the screen on purpose. */
export type SharingPreview = 'loading' | 'error'

export async function fetchSharing(patientId: Id, preview?: SharingPreview): Promise<Sharing> {
  const params = new URLSearchParams({ patientId })
  if (preview) params.set('state', preview)
  const res = await fetch(`/api/mypd/consent?${params.toString()}`)
  if (!res.ok) throw new Error(`Sharing settings failed with ${res.status}`)
  return SharingSchema.parse(await res.json())
}

export async function saveSharing(
  patientId: Id,
  change: SharingChange,
  date: IsoDate,
): Promise<Sharing['consent']> {
  const res = await fetch('/api/mypd/consent', {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ patientId, change, date }),
  })
  if (!res.ok) throw new Error(`Saving sharing failed with ${res.status}`)
  return ConsentSchema.parse(await res.json())
}
