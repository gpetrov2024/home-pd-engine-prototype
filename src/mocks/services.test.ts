import { setupServer } from 'msw/node'
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import { emit } from '@/engine/events'
import { useSimulation } from '@/engine/simulation'
import { patientId } from '@/mocks/seed'
import {
  KpisSchema,
  PatientDetailSchema,
  RiskListSchema,
  TaskListSchema,
  TeamsNoticesSchema,
  clinicApi,
} from './api'
import { handlers as dynamics } from './handlers/dynamics'
import { handlers as fabric } from './handlers/fabric'
import { handlers as powerbi } from './handlers/powerbi'
import { handlers as sharesource } from './handlers/sharesource'
import { handlers as teams } from './handlers/teams'
import { setSystemFailing } from './service'

const server = setupServer(...sharesource, ...fabric, ...dynamics, ...teams, ...powerbi)
const BASE = window.location.origin

beforeAll(() => server.listen())
afterAll(() => server.close())
beforeEach(() => emit('demo.reset', {}))

const get = (path: string) => fetch(BASE + path)
const post = (path: string, body: unknown) =>
  fetch(BASE + path, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })

const maria = patientId('maria')

describe('mock data services', () => {
  it('lists every persona, not scored yet, before the first night', async () => {
    const list = RiskListSchema.parse(await (await get(clinicApi.riskList())).json())
    expect(list.clock.day).toBe(0)
    expect(list.rows).toHaveLength(9)
    expect(list.rows.every((r) => r.engineStatus === 'not-scored-yet')).toBe(true)
  })

  it('after one night ranks the list, with Maria G. flagged high and a task', async () => {
    useSimulation.getState().advanceOneNight()
    const list = RiskListSchema.parse(await (await get(clinicApi.riskList())).json())
    const scores = list.rows.map((r) => r.score?.score ?? -1)
    expect(scores).toEqual([...scores].sort((a, b) => b - a))
    const row = list.rows.find((r) => r.patient.id === maria)
    expect(row).toMatchObject({ engineStatus: 'scored', isNew: true })
    expect(row?.score?.level).toBe('high')
    expect(row?.task?.status).toBe('open')
    expect(row?.flag?.reasons.length).toBeGreaterThan(0)
  })

  it('filters to new patients for the day 0 to 90 view', async () => {
    const list = RiskListSchema.parse(
      await (await get(clinicApi.riskList({ newOnly: true }))).json(),
    )
    expect(list.rows.length).toBeGreaterThan(0)
    expect(list.rows.every((r) => r.isNew)).toBe(true)
  })

  it('shows nights only up to today', async () => {
    const before = (await (await get(clinicApi.nights(maria))).json()) as { date: string }[]
    useSimulation.getState().advanceOneNight()
    const after = (await (await get(clinicApi.nights(maria))).json()) as { date: string }[]
    expect(after.length).toBe(before.length + 1)
    expect(after.at(-1)?.date).toBe('2026-03-03')
  })

  it('logging an outcome closes the task and counts as contact within 5 days', async () => {
    useSimulation.getState().advanceOneNight()
    const open = TaskListSchema.parse(
      await (await get(clinicApi.tasks({ status: ['open'] }))).json(),
    )
    const task = open.tasks.find((t) => t.patient.id === maria)?.task
    expect(task).toBeDefined()

    const res = await post(clinicApi.outcomes(), {
      taskId: task?.id,
      loggedBy: 'staff-nurse',
      action: 'called',
      reached: 'patient',
      result: 'back-on-track',
      followedSuggestion: true,
    })
    expect(res.status).toBe(201)

    const detail = PatientDetailSchema.parse(await (await get(clinicApi.patient(maria))).json())
    expect(detail.row.task).toBeNull()
    expect(detail.outcomes).toHaveLength(1)
    const kpis = KpisSchema.parse(await (await get(clinicApi.kpis())).json())
    expect(kpis.contactedWithin5Days).toBe(1)
  })

  it('rejects a "not at risk" dismissal without a reason', async () => {
    useSimulation.getState().advanceOneNight()
    const { tasks } = TaskListSchema.parse(await (await get(clinicApi.tasks())).json())
    const res = await post(clinicApi.outcomes(), {
      taskId: tasks[0]?.task.id,
      loggedBy: 'staff-nurse',
      action: 'not-at-risk',
      reached: 'no-one',
      result: 'no-change',
      followedSuggestion: false,
      whyNotFollowed: 'Known reason',
    })
    expect(res.status).toBe(400)
  })

  it('coding an exit marks the patient exited and stops scoring', async () => {
    const res = await post(clinicApi.exits(), {
      patientId: maria,
      reason: 'in-center-hd',
      recordedBy: 'staff-nurse',
    })
    expect(res.status).toBe(201)
    useSimulation.getState().advanceOneNight()
    const detail = PatientDetailSchema.parse(await (await get(clinicApi.patient(maria))).json())
    expect(detail.row).toMatchObject({ engineStatus: 'exited', score: null })
    expect(detail.row.patient.status).toBe('exited')
    expect(detail.exit?.date).toBe('2026-03-02')
  })

  it('shows the baseline reset for Dev S.', async () => {
    const detail = PatientDetailSchema.parse(
      await (await get(clinicApi.patient(patientId('dev')))).json(),
    )
    expect(detail.row.baselineResetOn).not.toBeNull()
    expect(detail.prescriptions.previous).toHaveLength(1)
  })

  it('sends a Teams notice per flag and escalates after day 5', async () => {
    useSimulation.getState().advanceDays(7)
    const { notices } = TeamsNoticesSchema.parse(await (await get(clinicApi.notices())).json())
    expect(notices.some((n) => n.patientName === 'Maria G.')).toBe(true)
    const esc = TaskListSchema.parse(await (await get(clinicApi.escalations())).json())
    expect(esc.tasks.length).toBeGreaterThan(0)
    expect(esc.tasks.every((t) => t.task.status === 'escalated')).toBe(true)
  })

  it('can fail on purpose: per request or per system', async () => {
    expect((await get(clinicApi.riskList({}, 'error'))).status).toBe(503)
    setSystemFailing('dynamics', true)
    expect((await get(clinicApi.tasks())).status).toBe(503)
    expect((await get(clinicApi.riskList())).status).toBe(200)
    emit('demo.reset', {})
    expect((await get(clinicApi.tasks())).status).toBe(200)
  })

  it('sends empty lists on purpose', async () => {
    useSimulation.getState().advanceOneNight()
    const list = RiskListSchema.parse(await (await get(clinicApi.riskList({}, 'empty'))).json())
    expect(list.rows).toEqual([])
  })

  it('answers 404 for an unknown patient or task', async () => {
    expect((await get(clinicApi.patient('nobody'))).status).toBe(404)
    expect((await get(clinicApi.task('nope'))).status).toBe(404)
  })
})
