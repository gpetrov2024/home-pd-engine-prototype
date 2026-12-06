import { delay, HttpResponse } from 'msw'
import type { z } from 'zod'
import { create } from 'zustand'
import { createJSONStorage, persist } from 'zustand/middleware'
import type { CarePartner, ExitReason, Id } from '@/contracts/domain'
import { on } from '@/engine/events'
import type { PreviewState } from './api'

/**
 * MOCK SERVICE HELPERS AND STATE (owner: engine / Davin)
 *
 * Every simulated system answers through respond(): a short delay so loading
 * states show, an error when asked, and a schema check on the way out.
 */

export type SystemId = 'sharesource' | 'fabric' | 'dynamics' | 'teams' | 'powerbi' | 'acs'

interface MockServerState {
  /** Systems the presenter has switched to failing (Under the hood, #40). */
  failing: Partial<Record<SystemId, boolean>>
  /** Exit reasons coded during the demo. */
  exits: ExitReason[]
  /** Patients who placed a reorder in MyPD (from 'reorder.confirmed'). */
  reordered: Id[]
  /** Care partners changed in MyPD (from 'carePartner.changed'). null means removed. */
  carePartners: Record<Id, CarePartner | null>
}

const initial: MockServerState = { failing: {}, exits: [], reordered: [], carePartners: {} }

export const useMockServer = create<MockServerState>()(
  persist(() => initial, {
    name: 'pd-demo-mock-server',
    storage: createJSONStorage(() => sessionStorage),
  }),
)

on('demo.reset', () => useMockServer.setState(initial, true))
on('reorder.confirmed', ({ patientId }) =>
  useMockServer.setState((s) => ({ reordered: [...new Set([...s.reordered, patientId])] })),
)
on('carePartner.changed', ({ patientId, carePartner }) =>
  useMockServer.setState((s) => ({
    carePartners: { ...s.carePartners, [patientId]: carePartner },
  })),
)

/** Makes one system fail every request until switched back. */
export function setSystemFailing(system: SystemId, failing: boolean): void {
  useMockServer.setState((s) => ({ failing: { ...s.failing, [system]: failing } }))
}

/** 300 to 800 ms, like a real API. Skipped in tests. */
function latency(): number {
  return import.meta.env.MODE === 'test' ? 0 : 300 + Math.floor(Math.random() * 500)
}

export function previewState(request: Request): PreviewState | undefined {
  const state = new URL(request.url).searchParams.get('state')
  return state === 'loading' || state === 'empty' || state === 'error' ? state : undefined
}

/**
 * Waits, fails if asked to, then builds the body and checks it against the schema.
 * `build` returns undefined for "not found". A body that fails the schema is a
 * bug in the mock data, so it answers 500 and logs why.
 */
export async function respond<T>(
  system: SystemId,
  request: Request,
  schema: z.ZodType<T>,
  build: (opts: { empty: boolean }) => T | undefined,
  status = 200,
): Promise<Response> {
  const state = previewState(request)
  if (state === 'loading') await delay('infinite')
  await delay(latency())
  if (state === 'error' || useMockServer.getState().failing[system]) {
    return HttpResponse.json({ error: `Simulated ${system} outage` }, { status: 503 })
  }
  const body = build({ empty: state === 'empty' })
  if (body === undefined) return HttpResponse.json({ error: 'Not found' }, { status: 404 })
  const checked = schema.safeParse(body)
  if (!checked.success) {
    console.error(`Mock ${system} sent a bad shape`, checked.error.issues)
    return HttpResponse.json({ error: 'Bad mock data' }, { status: 500 })
  }
  return HttpResponse.json(checked.data as object, { status })
}

export function badRequest(message: string): Response {
  return HttpResponse.json({ error: message }, { status: 400 })
}
