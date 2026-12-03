import { z } from 'zod'
import { SimClockSchema, StaffMemberSchema } from '@/contracts/schemas'
import type { PreviewState } from '@/mocks/api'

/**
 * Who's who for the systems map: staff and patients by id, so each step can
 * name the people involved. Sent by the simulated Fabric (handlers.ts).
 */
export const DirectorySchema = z.object({
  clock: SimClockSchema,
  staff: z.array(StaffMemberSchema),
  patients: z.array(
    z.object({
      id: z.string().min(1),
      name: z.string().min(1),
      carePartnerName: z.string().min(1).nullable(),
    }),
  ),
})
export type Directory = z.infer<typeof DirectorySchema>

export const DIRECTORY_URL = '/api/fabric/directory'

/** ?state=loading, error or empty shows that version of the screen on purpose. */
export async function fetchDirectory(preview?: PreviewState): Promise<Directory> {
  const url = preview ? `${DIRECTORY_URL}?state=${preview}` : DIRECTORY_URL
  const res = await fetch(url)
  if (!res.ok) throw new Error(`Directory failed with ${res.status}`)
  return DirectorySchema.parse(await res.json())
}
