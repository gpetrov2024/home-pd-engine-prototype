import { beforeEach, describe, expect, it } from 'vitest'
import { emit, on } from '@/engine/events'
import { useSimulation } from '@/engine/simulation'
import { useEngine } from '@/engine/store'
import {
  markRead,
  preferenceFor,
  sendMessage,
  setPreference,
  threadFor,
  threadSummaries,
  unreadByPatient,
} from './messages'

beforeEach(() => emit('demo.reset', {}))

describe('care messages (simulated Azure Communication Services)', () => {
  it('starts with no messages and every patient reached by phone', () => {
    expect(threadFor('p-maria')).toMatchObject({
      patientName: 'Maria G.',
      nurseName: 'J. Alvarez',
      preference: 'call',
      messages: [],
    })
    expect(threadSummaries()).toEqual([])
  })

  it('keeps a patient message unread for the nurse until they open the thread', () => {
    sendMessage({ patientId: 'p-maria', from: 'patient', body: '  I can’t talk right now  ' })
    const [message] = threadFor('p-maria')?.messages ?? []
    expect(message).toMatchObject({ authorName: 'Maria G.', body: 'I can’t talk right now' })
    expect(unreadByPatient()).toEqual({ 'p-maria': 1 })

    markRead('p-maria')
    expect(unreadByPatient()).toEqual({})
  })

  it('signs the nurse’s reply with their name and counts it as read', () => {
    sendMessage({ patientId: 'p-maria', from: 'nurse', body: 'Thanks, I’ll text instead.' })
    expect(threadFor('p-maria')?.messages[0]).toMatchObject({
      authorName: 'J. Alvarez',
      readByNurse: true,
    })
    expect(unreadByPatient()).toEqual({})
  })

  it('lists threads with unread first, for patients who aren’t flagged too', () => {
    sendMessage({ patientId: 'p-tom', from: 'patient', body: 'Old question' })
    markRead('p-tom')
    sendMessage({ patientId: 'p-robert', from: 'care-partner', authorName: 'A. Reyes', body: 'Hi' })
    expect(threadSummaries().map((t) => [t.patientName, t.unread])).toEqual([
      ['Robert K.', 1],
      ['Tom L.', 0],
    ])
  })

  it('announces each message, and a message never closes the task', () => {
    const heard: string[] = []
    const off = on('message.sent', ({ from }) => heard.push(from))
    useSimulation.getState().advanceOneNight()
    const tasksBefore = JSON.stringify(useEngine.getState().tasks)
    sendMessage({ patientId: 'p-maria', from: 'patient', body: 'Please text me' })
    off()
    expect(heard).toEqual(['patient'])
    expect(JSON.stringify(useEngine.getState().tasks)).toBe(tasksBefore)
  })

  it('remembers how the patient wants to be reached, until demo reset', () => {
    setPreference('p-maria', 'text')
    expect(preferenceFor('p-maria')).toBe('text')
    emit('demo.reset', {})
    expect(preferenceFor('p-maria')).toBe('call')
  })

  it('refuses unknown patients', () => {
    expect(sendMessage({ patientId: 'p-nobody', from: 'patient', body: 'Hi' })).toBeUndefined()
    expect(setPreference('p-nobody', 'text')).toBe(false)
    expect(markRead('p-nobody')).toBe(false)
  })
})
