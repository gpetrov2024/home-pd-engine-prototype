import { expectTypeOf } from 'vitest'
import type { z } from 'zod'
import type * as D from './domain'
import type { Outcome, RiskScore } from './domain'
import type * as S from './schemas'
import { OutcomeSchema, RiskScoreSchema } from './schemas'

// Two-way check: each schema parses to exactly its type. A field added to a type
// but not to its schema (or the other way round) fails the type check.
type Parsed<K extends keyof typeof S> = z.infer<(typeof S)[K]>
expectTypeOf<Parsed<'SimClockSchema'>>().toEqualTypeOf<D.SimClock>()
expectTypeOf<Parsed<'StaffMemberSchema'>>().toEqualTypeOf<D.StaffMember>()
expectTypeOf<Parsed<'CarePartnerSchema'>>().toEqualTypeOf<D.CarePartner>()
expectTypeOf<Parsed<'PrescriptionSchema'>>().toEqualTypeOf<D.Prescription>()
expectTypeOf<Parsed<'PatientSchema'>>().toEqualTypeOf<D.Patient>()
expectTypeOf<Parsed<'TreatmentSchema'>>().toEqualTypeOf<D.Treatment>()
expectTypeOf<Parsed<'RiskReasonSchema'>>().toEqualTypeOf<D.RiskReason>()
expectTypeOf<Parsed<'RiskScoreSchema'>>().toEqualTypeOf<D.RiskScore>()
expectTypeOf<Parsed<'FlagSchema'>>().toEqualTypeOf<D.Flag>()
expectTypeOf<Parsed<'SuggestedNextStepSchema'>>().toEqualTypeOf<D.SuggestedNextStep>()
expectTypeOf<Parsed<'TaskSchema'>>().toEqualTypeOf<D.Task>()
expectTypeOf<Parsed<'OutcomeSchema'>>().toEqualTypeOf<D.Outcome>()
expectTypeOf<Parsed<'ExitReasonSchema'>>().toEqualTypeOf<D.ExitReason>()
expectTypeOf<Parsed<'ConsentSchema'>>().toEqualTypeOf<D.Consent>()
expectTypeOf<Parsed<'SupplyItemSchema'>>().toEqualTypeOf<D.SupplyItem>()
expectTypeOf<Parsed<'SupplyLevelSchema'>>().toEqualTypeOf<D.SupplyLevel>()
expectTypeOf<Parsed<'SupplyForecastSchema'>>().toEqualTypeOf<D.SupplyForecast>()
expectTypeOf<Parsed<'OrderLineSchema'>>().toEqualTypeOf<D.OrderLine>()
expectTypeOf<Parsed<'DeliveryWindowSchema'>>().toEqualTypeOf<D.DeliveryWindow>()
expectTypeOf<Parsed<'AddressSchema'>>().toEqualTypeOf<D.Address>()
expectTypeOf<Parsed<'OrderSchema'>>().toEqualTypeOf<D.Order>()
expectTypeOf<Parsed<'DeliverySchema'>>().toEqualTypeOf<D.Delivery>()
expectTypeOf<Parsed<'TripSchema'>>().toEqualTypeOf<D.Trip>()
expectTypeOf<Parsed<'VisitSchema'>>().toEqualTypeOf<D.Visit>()

const score: RiskScore = {
  patientId: 'patient-maria',
  date: '2026-03-03',
  score: 72,
  level: 'high',
  reasons: [{ code: 'short-treatments', label: '3 short treatments in 7 days' }],
  newPatientThresholds: true,
  flaggedOnlyByNewPatientThresholds: false,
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
