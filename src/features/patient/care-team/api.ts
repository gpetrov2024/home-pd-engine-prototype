import { z } from 'zod'
import { CarePartnerSchema } from '@/contracts/schemas'
import type { CarePartner, Id, IsoDate } from '@/contracts/domain'

/** What the care team screen reads (handlers.ts sends it). */
export const CareTeamSchema = z.object({
  patientName: z.string().min(1),
  clinicName: z.string().min(1),
  nurseName: z.string().min(1),
  careTeamPhone: z.string().min(1),
  carePartner: CarePartnerSchema.nullable(),
  /** From the patient's sharing settings. False pauses what the care partner sees. */
  sharingWithCarePartner: z.boolean(),
})
export type CareTeam = z.infer<typeof CareTeamSchema>

/** ?state=loading or error shows that version of the screen on purpose. */
export type CareTeamPreview = 'loading' | 'error'

export async function fetchCareTeam(patientId: Id, preview?: CareTeamPreview): Promise<CareTeam> {
  const params = new URLSearchParams({ patientId })
  if (preview) params.set('state', preview)
  const res = await fetch(`/api/mypd/care-team?${params.toString()}`)
  if (!res.ok) throw new Error(`Care team failed with ${res.status}`)
  return CareTeamSchema.parse(await res.json())
}

/** Adds or changes the care partner, or removes them with null. */
export async function saveCarePartner(
  patientId: Id,
  carePartner: CarePartner | null,
  date: IsoDate,
): Promise<CareTeam> {
  const res = await fetch('/api/mypd/care-team/partner', {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ patientId, carePartner, date }),
  })
  if (!res.ok) throw new Error(`Saving the care partner failed with ${res.status}`)
  return CareTeamSchema.parse(await res.json())
}
