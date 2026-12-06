import { z } from 'zod'
import type { Id } from '@/contracts/domain'
import type { ContactPreference, MessageSender } from '@/contracts/domain'
import {
  CareMessageSchema,
  ContactPreferenceSchema,
  ExitReasonCodeSchema,
  ExitReasonSchema,
  FlagSchema,
  MessageThreadSchema,
  OutcomeActionSchema,
  OutcomeResultSchema,
  OutcomeSchema,
  PatientSchema,
  PrescriptionSchema,
  RiskLevelSchema,
  RiskReasonSchema,
  RiskScoreSchema,
  SimClockSchema,
  TaskSchema,
  TaskStatusSchema,
  TreatmentSchema,
} from '@/contracts/schemas'

/**
 * CLINIC MOCK API: SHAPES AND CALLS (owner: engine / Davin)
 *
 * The public side of the mock data services (#28). Clinic screens import from
 * this file only: the shapes each endpoint sends, and a typed fetch for each.
 * Every response is checked with these schemas on both ends, so broken mock
 * data fails loudly instead of showing wrong numbers.
 *
 * Every call takes an optional `preview` to force a screen state on purpose:
 * 'loading' never answers, 'error' fails, 'empty' sends an empty list.
 */

export type PreviewState = 'loading' | 'empty' | 'error'

// ---- Shapes ----

/** Why the engine is or isn't scoring a patient. */
export const EngineStatusSchema = z.enum([
  'scored',
  /** Before the presenter moves forward the first night. */
  'not-scored-yet',
  'exited',
  'consent-withdrawn',
])

/** One row of the ranked risk list (simulated Fabric live care zone). */
export const RiskListRowSchema = z.object({
  patient: PatientSchema,
  /** Days since pdStartDate, on today's simulated date. */
  daysOnPd: z.number().int(),
  /** In the first 90 days (tighter thresholds). */
  isNew: z.boolean(),
  engineStatus: EngineStatusSchema,
  /** Latest nightly score. Null until scored, or once scoring stops. */
  score: RiskScoreSchema.nullable(),
  /** The flag behind the live task, if there is one. */
  flag: FlagSchema.nullable(),
  /** The open or escalated task, if there is one. */
  task: TaskSchema.nullable(),
  /** Set when a prescription change moved this patient's baseline, e.g. Dev S. */
  baselineResetOn: z.string().nullable(),
})
export type RiskListRow = z.infer<typeof RiskListRowSchema>

export const RiskListSchema = z.object({
  clock: SimClockSchema,
  /** Highest score first. Patients not scored come last, by name. */
  rows: z.array(RiskListRowSchema),
})
export type RiskList = z.infer<typeof RiskListSchema>

export const PatientDetailSchema = z.object({
  clock: SimClockSchema,
  row: RiskListRowSchema,
  /** Up to the last 28 nights, oldest first, ending today. */
  nights: z.array(TreatmentSchema),
  prescriptions: z.object({
    current: PrescriptionSchema,
    previous: z.array(PrescriptionSchema),
  }),
  /** Every flag, task and outcome for the patient, oldest first. */
  flags: z.array(FlagSchema),
  tasks: z.array(TaskSchema),
  outcomes: z.array(OutcomeSchema),
  exit: ExitReasonSchema.nullable(),
})
export type PatientDetail = z.infer<typeof PatientDetailSchema>

/** A task with what the nurse needs next to it (simulated Dynamics 365). */
export const TaskViewSchema = z.object({
  task: TaskSchema,
  flag: FlagSchema,
  patient: PatientSchema,
  outcome: OutcomeSchema.nullable(),
})
export type TaskView = z.infer<typeof TaskViewSchema>

export const TaskListSchema = z.object({
  clock: SimClockSchema,
  /** Soonest due first. */
  tasks: z.array(TaskViewSchema),
})
export type TaskList = z.infer<typeof TaskListSchema>

/** The morning flag notice the nurse gets in Teams (simulated). */
export const TeamsNoticeSchema = z.object({
  id: z.string(),
  flagId: z.string(),
  taskId: z.string(),
  patientId: z.string(),
  patientName: z.string(),
  level: RiskLevelSchema,
  reasons: z.array(RiskReasonSchema),
  sentOn: z.string(),
})
export type TeamsNotice = z.infer<typeof TeamsNoticeSchema>

export const TeamsNoticesSchema = z.object({
  /** Newest first. */
  notices: z.array(TeamsNoticeSchema),
})

/** Pilot counts for the clinic manager, from this demo's simulated tasks only. */
export const KpisSchema = z.object({
  clock: SimClockSchema,
  flagsRaised: z.number().int(),
  /** Closed with a contact (not a dismissal) on or before the due date. */
  contactedWithin5Days: z.number().int(),
  openTasks: z.number().int(),
  escalatedTasks: z.number().int(),
  dismissedNotAtRisk: z.number().int(),
  exitsCoded: z.number().int(),
})
export type Kpis = z.infer<typeof KpisSchema>

/** What the nurse sends to log an outcome. Closes the task. */
export const OutcomeRequestSchema = z.object({
  taskId: z.string().min(1),
  loggedBy: z.string().min(1),
  action: OutcomeActionSchema,
  reached: z.enum(['patient', 'care-partner', 'no-one']),
  result: OutcomeResultSchema,
  followedSuggestion: z.boolean(),
  whyNotFollowed: z.string().min(1).optional(),
  notAtRiskReason: z.string().min(1).optional(),
  note: z.string().optional(),
})
export type OutcomeRequest = z.infer<typeof OutcomeRequestSchema>

/** What the nurse sends to code an exit. The date is today's simulated date. */
export const ExitRequestSchema = z.object({
  patientId: z.string().min(1),
  reason: ExitReasonCodeSchema,
  recordedBy: z.string().min(1),
  note: z.string().optional(),
})
export type ExitRequest = z.infer<typeof ExitRequestSchema>

// ---- URLs ----

// ---- Care messages (simulated Azure Communication Services) ----

/** The nurse's inbox: threads with at least one message, unread first. */
export const MessageInboxSchema = z.object({
  threads: z.array(
    z.object({
      patientId: z.string().min(1),
      patientName: z.string().min(1),
      preference: ContactPreferenceSchema,
      unread: z.number().int().nonnegative(),
      last: CareMessageSchema,
    }),
  ),
})
export type MessageInbox = z.infer<typeof MessageInboxSchema>

/** Unread messages to the care team, by patient id. For the "New message" mark on list rows. */
export const UnreadCountsSchema = z.object({
  unread: z.record(z.string(), z.number().int().nonnegative()),
})

function url(path: string, params: Record<string, string | undefined>, preview?: PreviewState) {
  const search = new URLSearchParams()
  for (const [k, v] of Object.entries(params)) if (v !== undefined) search.set(k, v)
  if (preview) search.set('state', preview)
  const q = search.toString()
  return q ? `${path}?${q}` : path
}

export const clinicApi = {
  riskList: (opts: { nurseId?: Id; newOnly?: boolean } = {}, preview?: PreviewState) =>
    url(
      '/api/fabric/patients',
      { nurseId: opts.nurseId, newOnly: opts.newOnly ? 'true' : undefined },
      preview,
    ),
  patient: (patientId: Id, preview?: PreviewState) =>
    url(`/api/fabric/patients/${patientId}`, {}, preview),
  nights: (patientId: Id, preview?: PreviewState) =>
    url(`/api/sharesource/patients/${patientId}/nights`, {}, preview),
  tasks: (
    opts: { status?: z.infer<typeof TaskStatusSchema>[]; assignedTo?: Id } = {},
    preview?: PreviewState,
  ) =>
    url(
      '/api/dynamics/tasks',
      { status: opts.status?.join(','), assignedTo: opts.assignedTo },
      preview,
    ),
  task: (taskId: Id, preview?: PreviewState) => url(`/api/dynamics/tasks/${taskId}`, {}, preview),
  escalations: (preview?: PreviewState) => url('/api/dynamics/escalations', {}, preview),
  notices: (preview?: PreviewState) => url('/api/teams/notices', {}, preview),
  kpis: (preview?: PreviewState) => url('/api/powerbi/kpis', {}, preview),
  outcomes: () => '/api/fabric/outcomes',
  inbox: (nurseId?: Id, preview?: PreviewState) => url('/api/acs/threads', { nurseId }, preview),
  unread: () => '/api/acs/unread',
  thread: (patientId: Id, preview?: PreviewState) =>
    url(`/api/acs/threads/${patientId}`, {}, preview),
  exits: () => '/api/fabric/exits',
}

// ---- Calls ----

export class MockApiError extends Error {
  readonly status: number
  constructor(status: number, message: string) {
    super(message)
    this.status = status
  }
}

async function getJson<T>(path: string, schema: z.ZodType<T>): Promise<T> {
  const res = await fetch(path)
  if (!res.ok) throw new MockApiError(res.status, `GET ${path} failed (${res.status})`)
  return schema.parse(await res.json())
}

async function postJson<T>(path: string, body: unknown, schema: z.ZodType<T>): Promise<T> {
  const res = await fetch(path, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })
  if (!res.ok) throw new MockApiError(res.status, `POST ${path} failed (${res.status})`)
  return schema.parse(await res.json())
}

export const fetchRiskList = (opts?: { nurseId?: Id; newOnly?: boolean }, preview?: PreviewState) =>
  getJson(clinicApi.riskList(opts, preview), RiskListSchema)

export const fetchPatientDetail = (patientId: Id, preview?: PreviewState) =>
  getJson(clinicApi.patient(patientId, preview), PatientDetailSchema)

export const fetchNights = (patientId: Id, preview?: PreviewState) =>
  getJson(clinicApi.nights(patientId, preview), z.array(TreatmentSchema))

export const fetchTasks = (
  opts?: { status?: z.infer<typeof TaskStatusSchema>[]; assignedTo?: Id },
  preview?: PreviewState,
) => getJson(clinicApi.tasks(opts, preview), TaskListSchema)

export const fetchTask = (taskId: Id, preview?: PreviewState) =>
  getJson(clinicApi.task(taskId, preview), TaskViewSchema)

export const fetchEscalations = (preview?: PreviewState) =>
  getJson(clinicApi.escalations(preview), TaskListSchema)

export const fetchNotices = (preview?: PreviewState) =>
  getJson(clinicApi.notices(preview), TeamsNoticesSchema)

export const fetchKpis = (preview?: PreviewState) => getJson(clinicApi.kpis(preview), KpisSchema)

/** Logs what the nurse did and closes the task. "Not at risk" needs notAtRiskReason. */
export const logOutcome = (body: OutcomeRequest) =>
  postJson(clinicApi.outcomes(), body, OutcomeSchema)

/** Codes why a patient left home PD. Scoring stops for them. */
export const recordExit = (body: ExitRequest) => postJson(clinicApi.exits(), body, ExitReasonSchema)

// ---- Care messages (simulated Azure Communication Services) ----
// MyPD and the clinic both use these. Each returns the whole thread after the change.

export const fetchInbox = (nurseId?: Id, preview?: PreviewState) =>
  getJson(clinicApi.inbox(nurseId, preview), MessageInboxSchema)

export const fetchUnread = async () =>
  (await getJson(clinicApi.unread(), UnreadCountsSchema)).unread

export const fetchThread = (patientId: Id, preview?: PreviewState) =>
  getJson(clinicApi.thread(patientId, preview), MessageThreadSchema)

export const sendCareMessage = (
  patientId: Id,
  body: { from: MessageSender; authorName?: string; body: string },
) => postJson(`/api/acs/threads/${patientId}/messages`, body, MessageThreadSchema)

/** The nurse opened the thread. */
export const markThreadRead = (patientId: Id) =>
  postJson(`/api/acs/threads/${patientId}/read`, {}, MessageThreadSchema)

export async function saveContactPreference(patientId: Id, preference: ContactPreference) {
  const path = `/api/acs/threads/${patientId}/preference`
  const res = await fetch(path, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ preference }),
  })
  if (!res.ok) throw new MockApiError(res.status, `PUT ${path} failed (${res.status})`)
  return MessageThreadSchema.parse(await res.json())
}
