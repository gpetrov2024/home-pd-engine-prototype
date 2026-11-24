import { delay, http, HttpResponse } from 'msw'

/**
 * Example handler showing the pattern (owner: engine / Davin).
 * Real endpoints go in each feature's handlers.ts, or here for shared systems.
 * Add a short delay so loading states are visible, as a real API would have.
 */
export const handlers = [
  http.get('/api/status', async () => {
    await delay(300)
    return HttpResponse.json({ ok: true, simulated: true })
  }),
]
