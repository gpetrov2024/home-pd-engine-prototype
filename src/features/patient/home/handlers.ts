import { delay, http, HttpResponse } from 'msw'
import { patients, treatmentsByPatient } from '@/mocks/seed'
import { CARE_TEAM_PHONE } from '../shared/phone'
import { currentCarePartner, currentConsent, currentSupply } from '../shared/server'
import type { HomeSummary } from './api'

/**
 * MOCK API for the MyPD home (owner: Dylan). Stands in for Sharesource
 * (nights) and JD Edwards (supplies), both simulated. Reads the seed data.
 *
 * ?state=loading never answers, ?state=error fails, ?state=empty sends no
 * nights, so every screen state can be shown on purpose.
 */

const NIGHTS_SHOWN = 7

export const handlers = [
  http.get('/api/mypd/home', async ({ request }) => {
    const url = new URL(request.url)
    const patientId = url.searchParams.get('patientId') ?? ''
    const asOf = url.searchParams.get('asOf') ?? ''
    const state = url.searchParams.get('state')

    if (state === 'loading') await delay('infinite')
    await delay(400)
    if (state === 'error') return new HttpResponse(null, { status: 503 })

    const patient = patients.find((p) => p.id === patientId)
    const consent = currentConsent(patientId)
    if (!patient || !consent || !asOf) return new HttpResponse(null, { status: 404 })

    const nights =
      state === 'empty'
        ? []
        : (treatmentsByPatient[patientId] ?? []).filter((t) => t.date <= asOf).slice(-NIGHTS_SHOWN)

    const body: HomeSummary = {
      // The care partner as it stands in the demo, so adding or removing one shows here.
      patient: { ...patient, carePartner: currentCarePartner(patientId) },
      nights,
      supply: currentSupply(patientId, asOf) ?? null,
      consent,
      careTeamPhone: CARE_TEAM_PHONE,
      updatedAt: '6:12 am',
    }
    return HttpResponse.json(body)
  }),
]
