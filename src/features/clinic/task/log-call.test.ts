import { describe, expect, it } from 'vitest'
import { checkLogCall, startingValues } from './log-call'

describe('Log call checks', () => {
  it('starts on the action that matches the suggestion', () => {
    expect(startingValues('call').action).toBe('called')
    expect(startingValues('retraining').action).toBe('retraining-booked')
  })

  it('says which answers are missing, and saves nothing', () => {
    const { errors, request } = checkLogCall({ whyNot: '', note: '' }, 't1', 'n1')
    expect(Object.keys(errors)).toEqual(['action', 'reached', 'result', 'followed'])
    expect(request).toBeUndefined()
  })

  it('asks why when the suggestion wasn’t followed', () => {
    const values = {
      action: 'called',
      reached: 'patient',
      result: 'no-change',
      followed: 'no',
      whyNot: '  ',
      note: '',
    } as const
    expect(checkLogCall(values, 't1', 'n1').errors.whyNot).toMatch(/what you did instead/)
    const ok = checkLogCall({ ...values, whyNot: 'Booked a home visit' }, 't1', 'n1').request
    expect(ok).toMatchObject({ followedSuggestion: false, whyNotFollowed: 'Booked a home visit' })
  })

  it('builds the outcome, leaving out an empty note', () => {
    const { request } = checkLogCall(
      {
        action: 'called',
        reached: 'care-partner',
        result: 'back-on-track',
        followed: 'yes',
        whyNot: '',
        note: ' ',
      },
      't1',
      'n1',
    )
    expect(request).toEqual({
      taskId: 't1',
      loggedBy: 'n1',
      action: 'called',
      reached: 'care-partner',
      result: 'back-on-track',
      followedSuggestion: true,
    })
  })
})
