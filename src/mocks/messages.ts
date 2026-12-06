import { create } from 'zustand'
import { createJSONStorage, persist } from 'zustand/middleware'
import type {
  CareMessage,
  ContactPreference,
  Id,
  MessageSender,
  MessageThread,
} from '@/contracts/domain'
import { emit, on } from '@/engine/events'
import { NURSE_ID, staff } from './seed'
import { allPatients, findPatient, today } from './views'

/**
 * SIMULATED AZURE COMMUNICATION SERVICES: CARE MESSAGES (owner: engine / Davin)
 *
 * What the message service remembers: every message between a patient (or their
 * care partner) and the care team, who has read them, and how each patient
 * wants to be reached. MyPD and the clinic both go through the /api/acs
 * endpoints in handlers/acs.ts, never this store directly.
 *
 * In the product, MyPD's thread runs on Azure Communication Services chat, the
 * nurse is told in Teams and the contact is logged on the Dynamics 365 task.
 * A patient who picks "text" gets a text that only says a message is waiting,
 * never the message itself, because texts aren't private. Messages never feed
 * the risk model, and only a person ever writes one.
 */

interface MessageServerState {
  messages: CareMessage[]
  /** Choices made in MyPD, by patient id. Everyone else gets 'call'. */
  preferences: Record<Id, ContactPreference>
  /** Counter for readable ids and ordering (msg-1, msg-2, ...). */
  nextSeq: number
}

const initial: MessageServerState = { messages: [], preferences: {}, nextSeq: 1 }

export const useMessageServer = create<MessageServerState>()(
  persist(() => initial, {
    name: 'pd-demo-messages',
    storage: createJSONStorage(() => sessionStorage),
  }),
)

on('demo.reset', () => useMessageServer.setState(initial, true))

export const DEFAULT_PREFERENCE: ContactPreference = 'call'

export function preferenceFor(patientId: Id): ContactPreference {
  return useMessageServer.getState().preferences[patientId] ?? DEFAULT_PREFERENCE
}

function nurseNameFor(patientId: Id): string {
  const nurseId = findPatient(patientId)?.nurseId ?? NURSE_ID
  return staff.find((s) => s.id === nurseId)?.name ?? 'Your nurse'
}

/** Oldest first. */
function messagesFor(patientId: Id): CareMessage[] {
  return useMessageServer
    .getState()
    .messages.filter((m) => m.patientId === patientId)
    .sort((a, b) => a.seq - b.seq)
}

export function threadFor(patientId: Id): MessageThread | undefined {
  const patient = findPatient(patientId)
  if (!patient) return undefined
  return {
    patientId,
    patientName: patient.name,
    nurseName: nurseNameFor(patientId),
    preference: preferenceFor(patientId),
    messages: messagesFor(patientId),
  }
}

export interface ThreadSummary {
  patientId: Id
  patientName: string
  preference: ContactPreference
  unread: number
  last: CareMessage
}

/** Threads with at least one message for this nurse's patients, unread first, then newest. */
export function threadSummaries(nurseId: Id = NURSE_ID): ThreadSummary[] {
  const summaries: ThreadSummary[] = []
  for (const patient of allPatients()) {
    if (patient.nurseId !== nurseId) continue
    const messages = messagesFor(patient.id)
    const last = messages.at(-1)
    if (!last) continue
    summaries.push({
      patientId: patient.id,
      patientName: patient.name,
      preference: preferenceFor(patient.id),
      unread: messages.filter((m) => !m.readByNurse).length,
      last,
    })
  }
  return summaries.sort(
    (a, b) => Number(b.unread > 0) - Number(a.unread > 0) || b.last.seq - a.last.seq,
  )
}

/** Unread messages to the care team, by patient id. */
export function unreadByPatient(): Record<Id, number> {
  const counts: Record<Id, number> = {}
  for (const m of useMessageServer.getState().messages) {
    if (!m.readByNurse) counts[m.patientId] = (counts[m.patientId] ?? 0) + 1
  }
  return counts
}

/**
 * Saves one message and tells the other side. The nurse's own messages count as
 * read. The patient's and care partner's wait until the nurse opens the thread.
 * Returns undefined for an unknown patient.
 */
export function sendMessage(input: {
  patientId: Id
  from: MessageSender
  /** The patient's or care partner's name. The nurse's comes from the staff list. */
  authorName?: string
  body: string
}): CareMessage | undefined {
  const patient = findPatient(input.patientId)
  if (!patient) return undefined
  const authorName =
    input.from === 'nurse'
      ? nurseNameFor(input.patientId)
      : (input.authorName ?? (input.from === 'patient' ? patient.name : 'Care partner'))
  const { nextSeq } = useMessageServer.getState()
  const message: CareMessage = {
    id: `msg-${nextSeq}`,
    patientId: input.patientId,
    from: input.from,
    authorName,
    body: input.body.trim(),
    sentOn: today().date,
    seq: nextSeq,
    readByNurse: input.from === 'nurse',
  }
  useMessageServer.setState((s) => ({
    messages: [...s.messages, message],
    nextSeq: s.nextSeq + 1,
  }))
  emit('message.sent', { messageId: message.id, patientId: message.patientId, from: message.from })
  return message
}

/** The nurse opened the thread. Returns false for an unknown patient. */
export function markRead(patientId: Id): boolean {
  if (!findPatient(patientId)) return false
  const hadUnread = useMessageServer
    .getState()
    .messages.some((m) => m.patientId === patientId && !m.readByNurse)
  if (!hadUnread) return true
  useMessageServer.setState((s) => ({
    messages: s.messages.map((m) => (m.patientId === patientId ? { ...m, readByNurse: true } : m)),
  }))
  emit('message.read', { patientId })
  return true
}

/** Returns false for an unknown patient. */
export function setPreference(patientId: Id, preference: ContactPreference): boolean {
  if (!findPatient(patientId)) return false
  useMessageServer.setState((s) => ({
    preferences: { ...s.preferences, [patientId]: preference },
  }))
  emit('contactPreference.changed', { patientId, preference })
  return true
}
