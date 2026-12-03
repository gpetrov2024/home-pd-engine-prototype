import { setupServer } from 'msw/node'
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { emit } from '@/engine/events'
import { useSimulation } from '@/engine/simulation'
import { MockApiError, logOutcome } from '@/mocks/api'
import { handlers as dynamics } from '@/mocks/handlers/dynamics'
import { handlers as fabric } from '@/mocks/handlers/fabric'
import { listSituation, loadRiskList } from './load'
import { rankRows } from './rows'
import { NURSE_ID } from './staff'

const server = setupServer(...fabric, ...dynamics)
beforeAll(() => {
  server.listen()
  // The mock API calls relative paths, which Node's fetch can't resolve on its own.
  const mockedFetch = globalThis.fetch
  vi.stubGlobal('fetch', (input: RequestInfo | URL, init?: RequestInit) =>
    mockedFetch(typeof input === 'string' ? new URL(input, window.location.origin) : input, init),
  )
})
afterAll(() => {
  vi.unstubAllGlobals()
  server.close()
})
beforeEach(() => emit('demo.reset', {}))

describe('loading today’s calls from the mock API', () => {
  it('has no calls before the first night', async () => {
    const data = await loadRiskList()
    expect(data.rows).toEqual([])
    expect(data.notFlagged).toBe(0)
    expect(listSituation(data)).toBe('not-scored-yet')
  })

  it('tells an empty caseload apart, and passes errors on', async () => {
    expect(listSituation(await loadRiskList('empty'))).toBe('no-caseload')
    await expect(loadRiskList('error')).rejects.toBeInstanceOf(MockApiError)
  })

  it('puts Maria G. at the top after one night', async () => {
    useSimulation.getState().advanceOneNight()
    const data = await loadRiskList()
    const ranked = rankRows(data.rows, data.today)
    expect(ranked[0]?.patient.name).toMatch(/^Maria/)
    expect(ranked.every((row) => row.call.state === 'not-started')).toBe(true)
    expect(listSituation(data)).toBe('flagged')
  })

  it('shows a call logged today as done, and leaves out a not-at-risk dismissal', async () => {
    useSimulation.getState().advanceOneNight()
    const [first, second] = (await loadRiskList()).rows
    if (!first || !second) throw new Error('expected two flagged patients')
    await logOutcome({
      taskId: first.task.id,
      loggedBy: NURSE_ID,
      action: 'called',
      reached: 'patient',
      result: 'follow-up-needed',
      followedSuggestion: true,
    })
    await logOutcome({
      taskId: second.task.id,
      loggedBy: NURSE_ID,
      action: 'not-at-risk',
      reached: 'no-one',
      result: 'no-change',
      followedSuggestion: false,
      whyNotFollowed: 'Planned holiday',
      notAtRiskReason: 'Planned holiday',
    })
    const data = await loadRiskList()
    const done = data.rows.find((row) => row.patient.id === first.patient.id)
    expect(done?.call).toEqual({ state: 'done', on: data.today })
    expect(data.rows.some((row) => row.patient.id === second.patient.id)).toBe(false)
  })
})
