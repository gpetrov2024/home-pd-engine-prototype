import { http } from 'msw'
import { z } from 'zod'
import { ContactPreferenceSchema, MESSAGE_MAX, MessageThreadSchema } from '@/contracts/schemas'
import { MessageInboxSchema, UnreadCountsSchema } from '../api'
import {
  markRead,
  sendMessage,
  setPreference,
  threadFor,
  threadSummaries,
  unreadByPatient,
} from '../messages'
import { badRequest, respond } from '../service'

/**
 * SIMULATED AZURE COMMUNICATION SERVICES (owner: engine / Davin): care messages
 * between MyPD and the clinic, and how each patient wants to be reached.
 * State and rules live in ../messages.ts.
 */

const SendBody = z.object({
  from: z.enum(['patient', 'care-partner', 'nurse']),
  authorName: z.string().trim().min(1).max(80).optional(),
  body: z.string().trim().min(1).max(MESSAGE_MAX),
})

const PreferenceBody = z.object({ preference: ContactPreferenceSchema })

export const handlers = [
  http.get('/api/acs/threads', ({ request }) =>
    respond('acs', request, MessageInboxSchema, ({ empty }) => {
      const nurseId = new URL(request.url).searchParams.get('nurseId') ?? undefined
      return { threads: empty ? [] : threadSummaries(nurseId) }
    }),
  ),

  http.get('/api/acs/unread', ({ request }) =>
    respond('acs', request, UnreadCountsSchema, () => ({ unread: unreadByPatient() })),
  ),

  http.get('/api/acs/threads/:patientId', ({ request, params }) =>
    respond('acs', request, MessageThreadSchema, ({ empty }) => {
      const thread = threadFor(String(params.patientId))
      return thread && empty ? { ...thread, messages: [] } : thread
    }),
  ),

  http.post('/api/acs/threads/:patientId/messages', async ({ request, params }) => {
    const parsed = SendBody.safeParse(await request.json())
    if (!parsed.success) return badRequest('A message needs who sent it and some text.')
    const patientId = String(params.patientId)
    return respond(
      'acs',
      request,
      MessageThreadSchema,
      () => (sendMessage({ patientId, ...parsed.data }) ? threadFor(patientId) : undefined),
      201,
    )
  }),

  http.post('/api/acs/threads/:patientId/read', ({ request, params }) => {
    const patientId = String(params.patientId)
    return respond('acs', request, MessageThreadSchema, () =>
      markRead(patientId) ? threadFor(patientId) : undefined,
    )
  }),

  http.put('/api/acs/threads/:patientId/preference', async ({ request, params }) => {
    const parsed = PreferenceBody.safeParse(await request.json())
    if (!parsed.success) return badRequest('Choose call, text or mypd.')
    const patientId = String(params.patientId)
    return respond('acs', request, MessageThreadSchema, () =>
      setPreference(patientId, parsed.data.preference) ? threadFor(patientId) : undefined,
    )
  }),
]
