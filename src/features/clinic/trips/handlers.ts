import { delay, http, HttpResponse } from 'msw'
import { z } from 'zod'
import { emit } from '@/engine/events'
import type { TripApproval } from './api'
import { approveTripRecord, useTripApprovals } from './store'

/**
 * MOCK API for the nurse's trip approvals (owner: Theo), standing in for
 * Dynamics 365 (simulated). Approving sends 'trip.approved', so MyPD and the
 * Vantive console can show it.
 */

const ApproveBody = z.object({ approvedBy: z.string().min(1), date: z.iso.date() })

export const handlers = [
  http.get('/api/clinic/trips', async ({ request }) => {
    const state = new URL(request.url).searchParams.get('state')
    if (state === 'loading') await delay('infinite')
    await delay(300)
    if (state === 'error') return new HttpResponse(null, { status: 503 })
    const approvals: TripApproval[] = state === 'empty' ? [] : useTripApprovals.getState().requests
    return HttpResponse.json({ approvals })
  }),

  http.post('/api/clinic/trips/:tripId/approve', async ({ params, request }) => {
    await delay(600)
    const body = ApproveBody.safeParse(await request.json())
    if (!body.success) return new HttpResponse(null, { status: 400 })
    const approved = approveTripRecord(String(params.tripId), body.data.approvedBy, body.data.date)
    if (!approved) return new HttpResponse(null, { status: 404 })
    emit('trip.approved', {
      tripId: approved.tripId,
      patientId: approved.patientId,
      approvedBy: body.data.approvedBy,
    })
    return HttpResponse.json(approved)
  }),
]
