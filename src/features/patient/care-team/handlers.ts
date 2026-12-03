import { delay, http, HttpResponse } from 'msw'
import { z } from 'zod'
import type { Id } from '@/contracts/domain'
import { patients, staff } from '@/mocks/seed'
import { CARE_TEAM_PHONE } from '../shared/phone'
import { currentCarePartner, currentConsent, saveCarePartner } from '../shared/server'
import { NAME_MAX, RELATIONSHIP_MAX } from './content'
import type { CareTeam } from './api'

/**
 * MOCK API for the MyPD care team (owner: Dylan). Stands in for the patient's
 * record in the clinic system and their consent record (simulated Purview).
 */

function careTeamFor(patientId: Id): CareTeam | undefined {
  const patient = patients.find((p) => p.id === patientId)
  const nurse = staff.find((s) => s.id === patient?.nurseId)
  const consent = currentConsent(patientId)
  if (!patient || !nurse || !consent) return undefined
  return {
    patientName: patient.name,
    clinicName: patient.clinicName,
    nurseName: nurse.name,
    careTeamPhone: CARE_TEAM_PHONE,
    carePartner: currentCarePartner(patientId) ?? null,
    sharingWithCarePartner: consent.shareWithCarePartner,
  }
}

const SaveBody = z.object({
  patientId: z.string().min(1),
  carePartner: z
    .object({
      name: z.string().trim().min(1).max(NAME_MAX),
      relationship: z.string().trim().min(1).max(RELATIONSHIP_MAX),
    })
    .nullable(),
  date: z.iso.date(),
})

export const handlers = [
  http.get('/api/mypd/care-team', async ({ request }) => {
    const url = new URL(request.url)
    const state = url.searchParams.get('state')
    if (state === 'loading') await delay('infinite')
    await delay(300)
    if (state === 'error') return new HttpResponse(null, { status: 503 })
    const body = careTeamFor(url.searchParams.get('patientId') ?? '')
    return body ? HttpResponse.json(body) : new HttpResponse(null, { status: 404 })
  }),

  http.put('/api/mypd/care-team/partner', async ({ request }) => {
    await delay(500)
    const parsed = SaveBody.safeParse(await request.json())
    if (!parsed.success) return new HttpResponse(null, { status: 400 })
    const { patientId, carePartner, date } = parsed.data
    if (!saveCarePartner(patientId, carePartner, date)) {
      return new HttpResponse(null, { status: 404 })
    }
    const body = careTeamFor(patientId)
    return body ? HttpResponse.json(body) : new HttpResponse(null, { status: 404 })
  }),
]
