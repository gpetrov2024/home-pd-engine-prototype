import { z } from 'zod'
import {
  ConsentSchema,
  PatientSchema,
  SupplyForecastSchema,
  TreatmentSchema,
} from '@/contracts/schemas'
import type { Id, IsoDate } from '@/contracts/domain'

/**
 * The MyPD home summary, as the mock API sends it (handlers.ts) and the screen
 * reads it. Checked with the shared schemas so broken mock data fails loudly.
 */
export const HomeSummarySchema = z.object({
  patient: PatientSchema,
  /** Up to the last 7 nights, oldest first, ending on `asOf`. */
  nights: z.array(TreatmentSchema),
  supply: SupplyForecastSchema.nullable(),
  consent: ConsentSchema,
  careTeamPhone: z.string().min(1),
  /** When the cycler data last arrived, e.g. "6:12 am". */
  updatedAt: z.string().min(1),
})

export type HomeSummary = z.infer<typeof HomeSummarySchema>

/** Lets a presenter or reviewer see each screen state: ?state=loading, empty or error. */
export type PreviewState = 'loading' | 'empty' | 'error'

export function homeUrl(patientId: Id, asOf: IsoDate, preview?: PreviewState): string {
  const params = new URLSearchParams({ patientId, asOf })
  if (preview) params.set('state', preview)
  return `/api/mypd/home?${params.toString()}`
}

export async function fetchHome(
  patientId: Id,
  asOf: IsoDate,
  preview?: PreviewState,
): Promise<HomeSummary> {
  const res = await fetch(homeUrl(patientId, asOf, preview))
  if (!res.ok) throw new Error(`MyPD home failed with ${res.status}`)
  return HomeSummarySchema.parse(await res.json())
}

/** Demo account ids (sign-in screen) to seeded patient ids. The care partner sees Maria G. */
export function patientIdForAccount(accountId: string | null): Id | null {
  if (!accountId) return null
  if (accountId === 'j-burnham') return 'p-maria'
  const first = accountId.split('-')[0]
  return first ? `p-${first}` : null
}
