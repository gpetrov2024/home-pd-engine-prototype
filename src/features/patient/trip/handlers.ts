import { delay, http, HttpResponse } from 'msw'
import { z } from 'zod'
import { AddressSchema } from '@/contracts/schemas'
import { mariaTripIdea, patients, staff } from '@/mocks/seed'
import { findTrip, requestTrip, tripsFor } from '../shared/server'
import type { TripPage } from './api'
import { checkDates, nightsBetween } from './content'

/**
 * MOCK API for the MyPD trip request (owner: Dylan). Stands in for the Global
 * Travel Club (simulated). GET /api/trips/:tripId lets the clinic and the
 * Vantive console fetch a trip named by 'trip.requested'.
 */

const TripBody = z.object({
  patientId: z.string().min(1),
  label: z.string().trim().min(1),
  destination: AddressSchema,
  departOn: z.iso.date(),
  returnOn: z.iso.date(),
  date: z.iso.date(),
})

export const handlers = [
  http.get('/api/mypd/trips', async ({ request }) => {
    const url = new URL(request.url)
    const patientId = url.searchParams.get('patientId') ?? ''
    const state = url.searchParams.get('state')
    if (state === 'loading') await delay('infinite')
    await delay(300)
    if (state === 'error') return new HttpResponse(null, { status: 503 })

    const patient = patients.find((p) => p.id === patientId)
    const nurse = staff.find((s) => s.id === patient?.nurseId)
    if (!patient || !nurse) return new HttpResponse(null, { status: 404 })

    const demo = mariaTripIdea.patientId === patientId ? mariaTripIdea : null
    const body: TripPage = {
      patientName: patient.name,
      nurseName: nurse.name,
      bagsPerNight: patient.prescription.bagsPerNight,
      trips: tripsFor(patientId),
      demoTrip: demo && {
        label: demo.label,
        destination: demo.destination,
        departOn: demo.departOn,
        returnOn: demo.returnOn,
      },
    }
    return HttpResponse.json(body)
  }),

  http.post('/api/mypd/trips', async ({ request }) => {
    await delay(700)
    const parsed = TripBody.safeParse(await request.json())
    if (!parsed.success) return new HttpResponse(null, { status: 400 })
    const { patientId, label, destination, departOn, returnOn, date } = parsed.data
    if (Object.keys(checkDates(departOn, returnOn, date)).length > 0) {
      return new HttpResponse(null, { status: 422 })
    }
    if (!patients.some((p) => p.id === patientId)) return new HttpResponse(null, { status: 404 })
    const result = requestTrip({
      patientId,
      label,
      destination,
      departOn,
      returnOn,
      nights: nightsBetween(departOn, returnOn),
      placedOn: date,
    })
    return HttpResponse.json(result, { status: 201 })
  }),

  http.get('/api/trips/:tripId', async ({ params }) => {
    await delay(300)
    const trip = findTrip(String(params.tripId))
    return trip ? HttpResponse.json(trip) : new HttpResponse(null, { status: 404 })
  }),
]
