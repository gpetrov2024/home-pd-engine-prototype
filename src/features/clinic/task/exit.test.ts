import { describe, expect, it } from 'vitest'
import { checkExit, EXIT_NOTE_ERROR, EXIT_REASON_ERROR, exitLabel } from './exit'

describe('exit check', () => {
  it('needs a reason', () => {
    expect(checkExit(undefined, '', 'p-1', 'n-1')).toEqual({
      errors: { reason: EXIT_REASON_ERROR },
    })
  })

  it('needs a note only for “Other reason”', () => {
    expect(checkExit('other', '  ', 'p-1', 'n-1').errors.note).toBe(EXIT_NOTE_ERROR)
    expect(checkExit('transplant', '', 'p-1', 'n-1').request).toEqual({
      patientId: 'p-1',
      reason: 'transplant',
      recordedBy: 'n-1',
    })
  })

  it('sends a trimmed note when there is one', () => {
    expect(checkExit('other', ' Moved abroad ', 'p-1', 'n-1').request?.note).toBe('Moved abroad')
  })

  it('names each reason in plain words', () => {
    expect(exitLabel('in-center-hd')).toBe('Moved to in-center hemodialysis')
    expect(exitLabel('death')).toBe('Deceased')
  })
})
