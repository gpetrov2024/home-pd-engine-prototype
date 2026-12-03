import { describe, expect, it } from 'vitest'
import { checkDismissal, REASON_ERROR } from './dismiss'

describe('not at risk check', () => {
  it('needs a reason', () => {
    expect(checkDismissal('   ', 't1', 'n1')).toEqual({ error: REASON_ERROR })
  })

  it('builds a not-at-risk outcome with the reason', () => {
    expect(checkDismissal(' Planned holiday ', 't1', 'n1').request).toMatchObject({
      action: 'not-at-risk',
      result: 'no-change',
      notAtRiskReason: 'Planned holiday',
    })
  })
})
