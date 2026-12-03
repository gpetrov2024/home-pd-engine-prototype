import { delay, http, HttpResponse } from 'msw'
import { z } from 'zod'
import { patients } from '@/mocks/seed'
import { CARE_TEAM_PHONE } from '../shared/phone'
import { currentCarePartner, currentConsent, saveConsent } from '../shared/server'
import type { Sharing } from './api'

/**
 * MOCK API for MyPD sharing settings (owner: Dylan). Stands in for the
 * patient's consent record (simulated Purview).
 */

const SaveBody = z.object({
  patientId: z.string().min(1),
  change: z.object({
    shareWithEngine: z.boolean().optional(),
    shareWithCarePartner: z.boolean().optional(),
  }),
  date: z.iso.date(),
})

export const handlers = [
  http.get('/api/mypd/consent', async ({ request }) => {
    const url = new URL(request.url)
    const patientId = url.searchParams.get('patientId') ?? ''
    const state = url.searchParams.get('state')
    if (state === 'loading') await delay('infinite')
    await delay(300)
    if (state === 'error') return new HttpResponse(null, { status: 503 })

    const patient = patients.find((p) => p.id === patientId)
    const consent = currentConsent(patientId)
    if (!patient || !consent) return new HttpResponse(null, { status: 404 })

    const body: Sharing = {
      patientName: patient.name,
      carePartner: currentCarePartner(patientId) ?? null,
      consent,
      careTeamPhone: CARE_TEAM_PHONE,
    }
    return HttpResponse.json(body)
  }),

  http.put('/api/mypd/consent', async ({ request }) => {
    await delay(500)
    const parsed = SaveBody.safeParse(await request.json())
    if (!parsed.success) return new HttpResponse(null, { status: 400 })
    const { patientId, change, date } = parsed.data
    const saved = saveConsent(patientId, change, date)
    return saved ? HttpResponse.json(saved) : new HttpResponse(null, { status: 404 })
  }),
]
