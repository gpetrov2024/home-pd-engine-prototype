import { describe, expect, it } from 'vitest'
import type { Patient, SupplyForecast } from '@/contracts/domain'
import { addDaysIso, DEMO_START_DATE } from './clock'
import { maria, mariaNights, night } from './fixtures/maria'
import { levelFor, scorePatient, suggestNextStep } from './scoring'

const day = (n: number) => addDaysIso(DEMO_START_DATE, n)

/** Same as Maria but 14 months on PD, so established thresholds apply. */
const established: Patient = {
  ...maria,
  id: 'p-est',
  pdStartDate: day(-420),
  prescription: { ...maria.prescription, effectiveFrom: day(-420) },
}

const steady = (id: string, from: number, to: number, uf = 900) =>
  Array.from({ length: to - from + 1 }, (_, i) => night(id, from + i, 'complete', uf))

describe('scoring rules', () => {
  it('flags Maria G. high on day 1 with her three reasons, most important first', () => {
    const score = scorePatient({ patient: maria, treatments: mariaNights, asOf: day(1) })
    expect(score.level).toBe('high')
    expect(score.newPatientThresholds).toBe(true)
    expect(score.reasons.map((r) => r.code)).toEqual([
      'short-treatments',
      'uf-down',
      'drain-alarms',
    ])
    expect(score.reasons[0]?.label).toBe('3 short treatments in 7 days')
    expect(score.reasons[1]?.label).toMatch(/^Fluid removal down \d+% vs. the weeks before$/)
  })

  it('gives a steady patient no reasons and "ok"', () => {
    const score = scorePatient({
      patient: established,
      treatments: steady('p-est', -40, 0),
      asOf: day(0),
    })
    expect(score).toMatchObject({ score: 0, level: 'ok', reasons: [] })
  })

  it('uses tighter thresholds in the first 90 days', () => {
    const twoShort = [
      ...steady('x', -40, -2),
      night('x', -1, 'short', 900),
      night('x', 0, 'short', 900),
    ]
    const asNew = scorePatient({ patient: maria, treatments: twoShort, asOf: day(0) })
    const asEst = scorePatient({ patient: established, treatments: twoShort, asOf: day(0) })
    expect(asNew.reasons.map((r) => r.code)).toContain('short-treatments')
    expect(asEst.reasons).toEqual([])
  })

  it('says when only the tighter thresholds raised the flag', () => {
    // 2 short nights and 3 drain alarms: medium for a new patient, nothing for an established one.
    const nights = [
      ...steady('x', -40, -2),
      night('x', -1, 'short', 900, 3),
      night('x', 0, 'short', 900),
    ]
    const asNew = scorePatient({ patient: maria, treatments: nights, asOf: day(0) })
    expect(asNew.level).toBe('medium')
    expect(asNew.flaggedOnlyByNewPatientThresholds).toBe(true)
    const asEst = scorePatient({ patient: established, treatments: nights, asOf: day(0) })
    expect(asEst).toMatchObject({ level: 'ok', flaggedOnlyByNewPatientThresholds: false })
  })

  it('doesn’t say so when the usual thresholds would have flagged it too', () => {
    const score = scorePatient({ patient: maria, treatments: mariaNights, asOf: day(1) })
    expect(score.level).toBe('high')
    expect(score.flaggedOnlyByNewPatientThresholds).toBe(false)
  })

  it('stops using new-patient thresholds on day 90', () => {
    const p = { ...maria, pdStartDate: day(-90) }
    expect(scorePatient({ patient: p, treatments: [], asOf: day(-1) }).newPatientThresholds).toBe(
      true,
    )
    expect(scorePatient({ patient: p, treatments: [], asOf: day(0) }).newPatientThresholds).toBe(
      false,
    )
  })

  it('makes two skipped nights high risk for a new patient (Omar F.) but medium for an established one', () => {
    const twoSkipped = [
      ...steady('x', -40, -2),
      night('x', -1, 'skipped', 0),
      night('x', 0, 'skipped', 0),
    ]
    expect(scorePatient({ patient: maria, treatments: twoSkipped, asOf: day(0) }).level).toBe(
      'high',
    )
    expect(scorePatient({ patient: established, treatments: twoSkipped, asOf: day(0) }).level).toBe(
      'medium',
    )
  })

  it('compares fluid removal with the baseline, and a prescription change resets it', () => {
    // Fluid removal changed on purpose with a new prescription 10 days ago.
    const nights = [...steady('x', -60, -10, 1100), ...steady('x', -9, 0, 800)]
    const before = scorePatient({ patient: established, treatments: nights, asOf: day(0) })
    expect(before.reasons.map((r) => r.code)).toContain('uf-down')

    const after = scorePatient({
      patient: established,
      treatments: nights,
      asOf: day(0),
      baselineFrom: day(-9),
    })
    expect(after.reasons).toEqual([])
    expect(after.baselineFrom).toBe(day(-9))
  })

  it('stays quiet on fluid removal without enough baseline nights', () => {
    const score = scorePatient({
      patient: maria,
      treatments: steady('x', -7, 0, 500),
      asOf: day(0),
    })
    expect(score.reasons).toEqual([])
  })

  it('counts drain alarms and other alarms separately', () => {
    const nights = [
      ...steady('x', -40, -7),
      ...Array.from({ length: 7 }, (_, i) => night('x', -6 + i, 'complete', 900, 1, 1)),
    ]
    const codes = scorePatient({
      patient: established,
      treatments: nights,
      asOf: day(0),
    }).reasons.map((r) => r.code)
    expect(codes).toEqual(['alarms-up', 'drain-alarms'])
  })

  it('adds supply reasons only when supply data says so', () => {
    const supply: SupplyForecast = {
      patientId: 'x',
      asOf: day(0),
      items: [],
      daysLeft: 5,
      reorderSuggested: true,
    }
    const score = scorePatient({
      patient: established,
      treatments: steady('x', -40, 0),
      supply,
      asOf: day(0),
    })
    expect(score.reasons.map((r) => r.code)).toEqual(['low-supplies', 'late-reorder'])
    expect(score.level).toBe('medium')

    const booked = scorePatient({
      patient: established,
      treatments: steady('x', -40, 0),
      supply: { ...supply, daysLeft: 9, nextDeliveryOn: day(2) },
      asOf: day(0),
    })
    expect(booked.reasons).toEqual([])
  })

  it('keeps at most 3 reasons and caps the score at 100', () => {
    const nights = [
      ...steady('x', -40, -7),
      ...Array.from({ length: 7 }, (_, i) =>
        night('x', -6 + i, i % 2 ? 'skipped' : 'short', 300, 2, 2),
      ),
    ]
    const score = scorePatient({ patient: maria, treatments: nights, asOf: day(0) })
    expect(score.reasons).toHaveLength(3)
    expect(score.score).toBe(100)
  })

  it('ignores nights after the scoring date', () => {
    const score = scorePatient({ patient: maria, treatments: mariaNights, asOf: day(0) })
    expect(score.reasons.map((r) => r.code)).not.toContain('drain-alarms')
  })

  it('maps scores to levels at 25 and 60', () => {
    expect([0, 24, 25, 59, 60, 100].map(levelFor)).toEqual([
      'ok',
      'ok',
      'medium',
      'medium',
      'high',
      'high',
    ])
  })

  it('suggests a phone-first next step from the top reason', () => {
    const score = scorePatient({ patient: maria, treatments: mariaNights, asOf: day(1) })
    expect(suggestNextStep(score)).toEqual({
      kind: 'call',
      text: 'Call to check on the treatment routine',
    })
  })
})
