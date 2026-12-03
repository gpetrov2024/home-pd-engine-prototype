import { delay, http, HttpResponse } from 'msw'
import { consents, patients, supplyForecast, treatmentsByPatient } from '@/mocks/seed'
import type { HomeSummary } from './api'

/**
 * MOCK API for the MyPD home (owner: Dylan). Stands in for Sharesource
 * (nights) and JD Edwards (supplies), both simulated. Reads the seed data.
 *
 * ?state=loading never answers, ?state=error fails, ?state=empty sends no
 * nights, so every screen state can be shown on purpose.
 */

const NIGHTS_SHOWN = 7
/** Fictional number from the reserved 555-01xx range. */
const CARE_TEAM_PHONE = '(555) 010-0100'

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
    const consent = consents.find((c) => c.patientId === patientId)
    if (!patient || !consent || !asOf) return new HttpResponse(null, { status: 404 })

    const nights =
      state === 'empty'
        ? []
        : (treatmentsByPatient[patientId] ?? []).filter((t) => t.date <= asOf).slice(-NIGHTS_SHOWN)

    const body: HomeSummary = {
      patient,
      nights,
      supply: supplyForecast(patientId, asOf) ?? null,
      consent,
      careTeamPhone: CARE_TEAM_PHONE,
      updatedAt: '6:12 am',
    }
    return HttpResponse.json(body)
  }),
]
