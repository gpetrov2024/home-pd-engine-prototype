import { delay, http, HttpResponse } from 'msw'
import { z } from 'zod'
import { DeliveryWindowSchema } from '@/contracts/schemas'
import { homeAddresses, patients } from '@/mocks/seed'
import {
  currentSupply,
  deliveryWindows,
  findOrder,
  pendingReorder,
  placeReorder,
  suggestedReorder,
} from '../shared/server'
import type { Supplies } from './api'

/**
 * MOCK API for MyPD supplies (owner: Dylan). Stands in for JD Edwards
 * (supplies and orders), simulated.
 *
 * GET /api/orders/:orderId is for any screen that hears 'reorder.confirmed',
 * such as the Vantive console, to fetch the order it names.
 */

const ReorderBody = z.object({
  patientId: z.string().min(1),
  window: DeliveryWindowSchema,
  date: z.iso.date(),
})

export const handlers = [
  http.get('/api/mypd/supplies', async ({ request }) => {
    const url = new URL(request.url)
    const patientId = url.searchParams.get('patientId') ?? ''
    const asOf = url.searchParams.get('asOf') ?? ''
    const state = url.searchParams.get('state')
    if (state === 'loading') await delay('infinite')
    await delay(400)
    if (state === 'error') return new HttpResponse(null, { status: 503 })

    const patient = patients.find((p) => p.id === patientId)
    const deliverTo = homeAddresses[patientId]
    if (!patient || !deliverTo || !asOf) return new HttpResponse(null, { status: 404 })

    const body: Supplies = {
      patientName: patient.name,
      carePartnerName: patient.carePartner?.name ?? null,
      supply: state === 'empty' ? null : (currentSupply(patientId, asOf) ?? null),
      suggested: suggestedReorder(patientId),
      windows: deliveryWindows(asOf),
      pendingOrder: pendingReorder(patientId, asOf) ?? null,
      deliverTo,
    }
    return HttpResponse.json(body)
  }),

  http.post('/api/mypd/reorders', async ({ request }) => {
    await delay(600)
    const parsed = ReorderBody.safeParse(await request.json())
    if (!parsed.success) return new HttpResponse(null, { status: 400 })
    const { patientId, window, date } = parsed.data
    if (pendingReorder(patientId, date)) return new HttpResponse(null, { status: 409 })
    const order = placeReorder(patientId, window, date)
    return order
      ? HttpResponse.json(order, { status: 201 })
      : new HttpResponse(null, { status: 404 })
  }),

  http.get('/api/orders/:orderId', async ({ params }) => {
    await delay(300)
    const order = findOrder(String(params.orderId))
    return order ? HttpResponse.json(order) : new HttpResponse(null, { status: 404 })
  }),
]
