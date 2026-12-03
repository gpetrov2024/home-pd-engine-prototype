import { http } from 'msw'
import { z } from 'zod'
import { TreatmentSchema } from '@/contracts/schemas'
import { seedEngineData } from '@/mocks/seed'
import { respond } from '../service'
import { findPatient, today } from '../views'

/**
 * SIMULATED SHARESOURCE (owner: engine / Davin): nightly cycler data.
 * Only nights up to today's simulated date; later ones appear as the clock moves.
 */
export const handlers = [
  http.get('/api/sharesource/patients/:id/nights', ({ request, params }) =>
    respond('sharesource', request, z.array(TreatmentSchema), ({ empty }) => {
      const id = String(params.id)
      if (!findPatient(id)) return undefined
      if (empty) return []
      const { date } = today()
      return seedEngineData.treatments(id).filter((t) => t.date <= date)
    }),
  ),
]
