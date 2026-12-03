import { http } from 'msw'
import type { ExitReason } from '@/contracts/domain'
import { OutcomeSchema } from '@/contracts/schemas'
import { closeTask } from '@/engine/actions'
import { emit } from '@/engine/events'
import { useEngine } from '@/engine/store'
import { previousPrescriptions, seedEngineData } from '@/mocks/seed'
import {
  ExitRequestSchema,
  OutcomeRequestSchema,
  PatientDetailSchema,
  RiskListSchema,
} from '../api'
import { ExitReasonSchema } from '@/contracts/schemas'
import { badRequest, respond, useMockServer } from '../service'
import { allPatients, findPatient, rankRows, riskRow, today } from '../views'

/**
 * SIMULATED MICROSOFT FABRIC (owner: engine / Davin): the live care zone the
 * clinic reads (patients with scores, flags and tasks), and the write-back of
 * nurse outcomes and coded exits that label the model.
 */

const NIGHTS_IN_DETAIL = 28

export const handlers = [
  http.get('/api/fabric/patients', ({ request }) =>
    respond('fabric', request, RiskListSchema, ({ empty }) => {
      const params = new URL(request.url).searchParams
      const nurseId = params.get('nurseId')
      const newOnly = params.get('newOnly') === 'true'
      const rows = empty
        ? []
        : allPatients()
            .filter((p) => !nurseId || p.nurseId === nurseId)
            .map(riskRow)
            .filter((r) => !newOnly || r.isNew)
      return { clock: today(), rows: rankRows(rows) }
    }),
  ),

  http.get('/api/fabric/patients/:id', ({ request, params }) =>
    respond('fabric', request, PatientDetailSchema, () => {
      const patient = findPatient(String(params.id))
      if (!patient) return undefined
      const { date } = today()
      const engine = useEngine.getState()
      const mine = <T extends { patientId: string }>(list: T[]) =>
        list.filter((x) => x.patientId === patient.id)
      return {
        clock: today(),
        row: riskRow(patient),
        nights: seedEngineData
          .treatments(patient.id)
          .filter((t) => t.date <= date)
          .slice(-NIGHTS_IN_DETAIL),
        prescriptions: { current: patient.prescription, previous: mine(previousPrescriptions) },
        flags: mine(engine.flags),
        tasks: mine(engine.tasks),
        outcomes: mine(engine.outcomes),
        exit: useMockServer.getState().exits.find((e) => e.patientId === patient.id) ?? null,
      }
    }),
  ),

  http.post('/api/fabric/outcomes', async ({ request }) => {
    const parsed = OutcomeRequestSchema.safeParse(await request.json().catch(() => null))
    if (!parsed.success) return badRequest('Outcome is missing fields')
    const { taskId, ...input } = parsed.data
    const task = useEngine.getState().tasks.find((t) => t.id === taskId)
    if (!task) return badRequest('Unknown task')
    if (task.status === 'closed') return badRequest('Task is already closed')
    const { date } = today()
    const check = OutcomeSchema.safeParse({
      ...input,
      id: 'check',
      taskId,
      patientId: task.patientId,
      loggedOn: date,
    })
    if (!check.success) return badRequest(check.error.issues[0]?.message ?? 'Bad outcome')

    return respond('fabric', request, OutcomeSchema, () => closeTask(taskId, input, date), 201)
  }),

  http.post('/api/fabric/exits', async ({ request }) => {
    const parsed = ExitRequestSchema.safeParse(await request.json().catch(() => null))
    if (!parsed.success) return badRequest('Exit reason is missing fields')
    const patient = findPatient(parsed.data.patientId)
    if (!patient) return badRequest('Unknown patient')
    if (useMockServer.getState().exits.some((e) => e.patientId === patient.id)) {
      return badRequest('Exit already coded')
    }

    return respond(
      'fabric',
      request,
      ExitReasonSchema,
      () => {
        const exit: ExitReason = { ...parsed.data, date: today().date }
        useMockServer.setState((s) => ({ exits: [...s.exits, exit] }))
        emit('patient.exited', {
          patientId: exit.patientId,
          reason: exit.reason,
          date: exit.date,
        })
        return exit
      },
      201,
    )
  }),
]
