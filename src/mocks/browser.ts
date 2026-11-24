import type { RequestHandler } from 'msw'
import { setupWorker } from 'msw/browser'

/**
 * MOCK API SETUP (owner: engine / Davin)
 *
 * Every simulated system (Sharesource, Fabric, Teams, Power BI, JD Edwards,
 * Pinpoint, Travel Club, Field Service) is a set of mock endpoints. Each module
 * keeps its own `handlers.ts` that exports `handlers`, and this file collects
 * them all automatically. Nobody edits a shared handler list.
 *
 * Mocks run in production too (Vercel), because this is a prototype with no backend.
 */

const files = import.meta.glob<{ handlers: RequestHandler[] }>(
  ['../features/**/handlers.ts', './handlers/*.ts'],
  { eager: true },
)

export const handlers: RequestHandler[] = Object.values(files).flatMap((f) => f.handlers ?? [])

export const worker = setupWorker(...handlers)
