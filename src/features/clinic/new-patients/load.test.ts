import { setupServer } from 'msw/node'
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { emit } from '@/engine/events'
import { useSimulation } from '@/engine/simulation'
import { handlers as dynamics } from '@/mocks/handlers/dynamics'
import { handlers as fabric } from '@/mocks/handlers/fabric'
import { loadNewPatients, sortNewPatients, type NewPatientRow } from './load'

const server = setupServer(...fabric, ...dynamics)

beforeAll(() => {
  server.listen()
  // The mock API calls relative paths, which Node's fetch can't resolve on its own.
  const mockedFetch = globalThis.fetch
  vi.stubGlobal('fetch', (input: RequestInfo | URL, init?: RequestInit) =>
    mockedFetch(typeof input === 'string' ? new URL(input, window.location.origin) : input, init),
  )
})
afterEach(() => server.resetHandlers())
afterAll(() => {
  vi.unstubAllGlobals()
  server.close()
})
beforeEach(() => emit('demo.reset', {}))

const all = (data: Awaited<ReturnType<typeof loadNewPatients>>) =>
  data.stages.flatMap((s) => s.rows)

describe('new patients', () => {
  it('lists only patients in their first 90 days, not scored before the first night', async () => {
    const data = await loadNewPatients()
    const rows = all(data)
    expect(rows.length).toBe(data.total)
    expect(rows.every((r) => r.day >= 0 && r.day < 90)).toBe(true)
    expect(rows.every((r) => r.status === 'not-scored-yet' && !r.earlyFlag)).toBe(true)
    expect(rows.map((r) => r.name)).toContain('Omar F.')
  })

  it('flags Omar F. early after the first night, in the days 15 to 30 stage', async () => {
    useSimulation.getState().advanceOneNight()
    const data = await loadNewPatients()
    const stage = data.stages.find((s) => s.label === 'Days 15 to 30')
    const omar = stage?.rows.find((r) => r.name === 'Omar F.')
    expect(omar).toMatchObject({ earlyFlag: true, level: 'high', day: 28 })
    expect(omar?.reasons.length).toBeGreaterThan(0)
    expect(data.earlyFlags).toBeGreaterThan(0)
  })

  it('puts early flags first, then higher risk, then the newest patient', () => {
    const row = (name: string, extra: Partial<NewPatientRow>): NewPatientRow => ({
      id: name,
      name,
      day: 20,
      status: 'scored',
      level: 'ok',
      reasons: [],
      earlyFlag: false,
      onlyTighterThresholds: false,
      ...extra,
    })
    const sorted = sortNewPatients([
      row('ok-new', { day: 16 }),
      row('medium', { level: 'medium' }),
      row('flagged', { earlyFlag: true, level: 'medium' }),
      row('unscored', { status: 'not-scored-yet', level: null }),
    ])
    expect(sorted.map((r) => r.name)).toEqual(['flagged', 'medium', 'ok-new', 'unscored'])
  })
})
