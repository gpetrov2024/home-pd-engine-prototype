import { setupServer } from 'msw/node'
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { emit } from '@/engine/events'
import { useSimulation } from '@/engine/simulation'
import { handlers as dynamics } from '@/mocks/handlers/dynamics'
import { handlers as fabric } from '@/mocks/handlers/fabric'
import { fetchTasks, logOutcome } from '@/mocks/api'
import { loadEscalations, sortEscalations, type EscalationRow } from './load'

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

const tom = (rows: EscalationRow[]) => rows.find((row) => row.patient.name === 'Tom L.')

describe('escalations', () => {
  it('has nothing to show before any task passes day 5', async () => {
    useSimulation.getState().advanceDays(6)
    expect((await loadEscalations()).rows).toEqual([])
  })

  it('shows Tom L. once his task is past day 5, with his nurse and how long it has been open', async () => {
    useSimulation.getState().advanceDays(7)
    const row = tom((await loadEscalations()).rows)
    expect(row).toMatchObject({ nurse: 'J. Alvarez', daysOpen: 6, daysPast: 1, level: 'medium' })
    expect(row?.topReason).toBeTruthy()
  })

  it('leaves out a task the nurse closed in time', async () => {
    useSimulation.getState().advanceOneNight()
    const before = await loadEscalations()
    expect(before.rows).toEqual([])
    const open = await fetchTasks({ status: ['open'] })
    const maria = open.tasks.find(({ patient }) => patient.name === 'Maria G.')
    if (!maria) throw new Error('No open task for Maria G.')
    await logOutcome({
      taskId: maria.task.id,
      loggedBy: 'staff-nurse',
      action: 'called',
      reached: 'patient',
      result: 'back-on-track',
      followedSuggestion: true,
    })
    useSimulation.getState().advanceDays(6)
    const names = (await loadEscalations()).rows.map((row) => row.patient.name)
    expect(names).toContain('Tom L.')
    expect(names).not.toContain('Maria G.')
  })

  it('puts the task open longest first', () => {
    const base = {
      level: 'medium',
      topReason: null,
      nurse: 'J. Alvarez',
      escalatedOn: null,
      daysOpen: 6,
      daysPast: 1,
      suggestedNextStep: { kind: 'call', text: 'Call' },
    } as const
    const rows: EscalationRow[] = [
      { ...base, taskId: 'b', patient: { id: 'b', name: 'B' }, createdOn: '2026-03-03' },
      { ...base, taskId: 'a', patient: { id: 'a', name: 'A' }, createdOn: '2026-03-01' },
      {
        ...base,
        taskId: 'c',
        patient: { id: 'c', name: 'C' },
        createdOn: '2026-03-03',
        level: 'high',
      },
    ]
    expect(sortEscalations(rows).map((row) => row.taskId)).toEqual(['a', 'c', 'b'])
  })
})
