import type { Outcome, RiskScore } from './domain'
import { OutcomeSchema, RiskScoreSchema } from './schemas'

const score: RiskScore = {
  patientId: 'patient-maria',
  date: '2026-03-03',
  score: 72,
  level: 'high',
  reasons: [{ code: 'short-treatments', label: '3 short treatments in 7 days' }],
  newPatientThresholds: true,
  baselineFrom: '2026-02-01',
}

const outcome: Outcome = {
  id: 'outcome-1',
  taskId: 'task-1',
  patientId: 'patient-maria',
  loggedOn: '2026-03-04',
  loggedBy: 'staff-nurse',
  action: 'called',
  reached: 'patient',
  result: 'back-on-track',
  followedSuggestion: true,
}

describe('contract schemas', () => {
  it('accepts a valid record', () => {
    expect(RiskScoreSchema.parse(score)).toEqual(score)
    expect(OutcomeSchema.parse(outcome)).toEqual(outcome)
  })

  it('rejects a risk level outside high, medium and ok', () => {
    expect(RiskScoreSchema.safeParse({ ...score, level: 'watch' }).success).toBe(false)
  })

  it('rejects more than 3 reasons and dates that are not calendar dates', () => {
    const reason = score.reasons[0]!
    expect(
      RiskScoreSchema.safeParse({ ...score, reasons: [reason, reason, reason, reason] }).success,
    ).toBe(false)
    expect(RiskScoreSchema.safeParse({ ...score, date: 'March 3' }).success).toBe(false)
  })

  it('needs a reason for a "not at risk" dismissal', () => {
    const dismissal = { ...outcome, action: 'not-at-risk', result: 'no-change' } as const
    expect(OutcomeSchema.safeParse(dismissal).success).toBe(false)
    expect(
      OutcomeSchema.safeParse({ ...dismissal, notAtRiskReason: 'Away on a planned trip' }).success,
    ).toBe(true)
  })
})
