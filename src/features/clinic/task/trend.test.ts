import { describe, expect, it } from 'vitest'
import type { Treatment } from '@/contracts/domain'
import {
  axisTicks,
  fluidCaption,
  fluidChange,
  fluidSentence,
  hoursCaption,
  hoursSentence,
  trendWindow,
} from './trend'

/** Nights from Feb 1 (day 1) on. */
function night(day: number, over: Partial<Treatment> = {}): Treatment {
  return {
    id: `n-${day}`,
    patientId: 'p-test',
    date: `2026-02-${String(day).padStart(2, '0')}`,
    status: 'complete',
    prescriptionId: 'rx',
    plannedMinutes: 540,
    actualMinutes: 540,
    ufMl: 1000,
    drainAlarms: 0,
    otherAlarms: 0,
    ...over,
  }
}
const days = (from: number, to: number, over: Partial<Treatment> = {}) =>
  Array.from({ length: to - from + 1 }, (_, i) => night(from + i, over))

// 28 nights, Feb 1 to Feb 28. The last 7 are Feb 22 to Feb 28.
const ASOF = '2026-02-28'

describe('trend window', () => {
  it('has nothing to compare with no nights', () => {
    const w = trendWindow([], '2026-02-01', ASOF)
    expect(w).toMatchObject({ baselineStart: null, baselineCount: 0, recent: [] })
    expect(hoursCaption(w)).toBe('No recent nights to compare yet')
    expect(fluidCaption(w)).toBe('No recent nights to compare yet')
  })

  it('starts the band at the first night shown when the baseline reaches further back', () => {
    const w = trendWindow(days(1, 28), '2026-01-10', ASOF)
    expect(w.baselineStart).toBe(0)
    expect(w.baselineCount).toBe(21)
    expect(w.recent).toHaveLength(7)
  })

  it('starts the band at baselineFrom when it is inside the nights shown', () => {
    const w = trendWindow(days(1, 28), '2026-02-11', ASOF)
    expect(w.baselineStart).toBe(10)
    expect(w.baselineCount).toBe(11)
  })

  it('draws no band when the baseline starts inside the last 7 nights', () => {
    const w = trendWindow(days(1, 28), '2026-02-25', ASOF)
    expect(w.baselineStart).toBeNull()
    expect(fluidCaption(w)).toBe('Too few baseline nights to compare fluid removal yet')
    expect(hoursCaption(w)).toMatch(/No baseline nights shown/)
  })
})

describe('anchored on the flag', () => {
  it('compares the 7 nights up to the flag, not the nights since', () => {
    const nights = [
      ...days(1, 14),
      ...days(15, 21, { status: 'short', actualMinutes: 300, ufMl: 750 }),
      ...days(22, 28),
    ]
    const w = trendWindow(nights, '2026-02-01', '2026-02-21', true)
    expect(w.flagIndex).toBe(20)
    expect(w.baselineCount).toBe(14)
    expect(hoursCaption(w)).toBe(
      '7 of the 7 nights up to the flag short or skipped, vs. 0 of 14 baseline nights',
    )
    expect(fluidCaption(w)).toBe(
      'Fluid removal down 25% in the 7 nights up to the flag vs. baseline, 750 mL a night against 1,000 mL',
    )
  })

  it('has no flag mark when the flag night is not shown', () => {
    expect(trendWindow(days(10, 28), '2026-01-01', '2026-02-05', true).flagIndex).toBeNull()
  })
})

describe('fluid caption', () => {
  it('says the drop and the amounts', () => {
    const w = trendWindow([...days(1, 21), ...days(22, 28, { ufMl: 800 })], null, ASOF)
    // No baselineFrom: nothing to compare.
    expect(fluidChange(w)).toBeNull()
    const withBase = trendWindow(
      [...days(1, 21), ...days(22, 28, { ufMl: 800 })],
      '2026-02-01',
      ASOF,
    )
    expect(fluidCaption(withBase)).toBe(
      'Fluid removal down 20% in the last 7 nights vs. baseline, 800 mL a night against 1,000 mL',
    )
  })

  it('says a rise as up', () => {
    const w = trendWindow([...days(1, 21), ...days(22, 28, { ufMl: 1100 })], '2026-02-01', ASOF)
    expect(fluidCaption(w)).toBe(
      'Fluid removal up 10% in the last 7 nights vs. baseline, 1,100 mL a night against 1,000 mL',
    )
  })

  it('says level when flat', () => {
    const w = trendWindow(days(1, 28), '2026-02-01', ASOF)
    expect(fluidCaption(w)).toBe(
      'Fluid removal in the last 7 nights level with baseline, 1,000 mL a night against 1,000 mL',
    )
  })

  it('leaves skipped nights out of the averages, like the engine', () => {
    const nights = [
      ...days(1, 21),
      ...days(22, 25, { ufMl: 900 }),
      ...days(26, 28, { status: 'skipped', actualMinutes: 0, ufMl: 0 }),
    ]
    expect(fluidChange(trendWindow(nights, '2026-02-01', ASOF))?.pct).toBe(-10)
  })

  it('needs 5 baseline nights', () => {
    expect(fluidChange(trendWindow(days(1, 28), '2026-02-18', ASOF))).toBeNull()
    expect(fluidChange(trendWindow(days(1, 28), '2026-02-17', ASOF))?.pct).toBe(0)
  })

  it('says when every recent night was skipped', () => {
    const nights = [
      ...days(1, 21),
      ...days(22, 28, { status: 'skipped', actualMinutes: 0, ufMl: 0 }),
    ]
    expect(fluidCaption(trendWindow(nights, '2026-02-01', ASOF))).toBe(
      'Every one of the last 7 nights was skipped',
    )
  })
})

describe('hours caption', () => {
  it('counts short and skipped nights on both sides', () => {
    const nights = [
      ...days(1, 20),
      night(21, { status: 'short', actualMinutes: 300 }),
      ...days(22, 25),
      night(26, { status: 'short', actualMinutes: 300 }),
      night(27, { status: 'skipped', actualMinutes: 0, ufMl: 0 }),
      night(28, { status: 'short', actualMinutes: 300 }),
    ]
    expect(hoursCaption(trendWindow(nights, '2026-02-01', ASOF))).toBe(
      '3 of the last 7 nights short or skipped, vs. 1 of 21 baseline nights',
    )
  })

  it('says full time when nothing was missed', () => {
    expect(hoursCaption(trendWindow(days(1, 28), '2026-02-01', ASOF))).toBe(
      'Full time on all of the last 7 nights, as in the 21 baseline nights',
    )
  })

  it('counts what exists when there are fewer than 7 nights', () => {
    expect(hoursCaption(trendWindow(days(25, 28), '2026-02-25', ASOF))).toBe(
      '0 of the last 4 nights short or skipped. No baseline nights shown to compare with.',
    )
  })
})

describe('screen reader sentences', () => {
  it('says one sentence per night', () => {
    expect(hoursSentence(night(3, { status: 'short', actualMinutes: 300 }), true)).toBe(
      'Feb 3: 5 of 9 hours, ended early. Baseline night.',
    )
    expect(fluidSentence(night(4, { status: 'skipped', ufMl: 0 }), 900, false)).toBe(
      'Feb 4: skipped, no fluid removed.',
    )
    expect(fluidSentence(night(5), 900, false)).toBe('Feb 5: 1,000 mL removed, target 900 mL.')
  })
})

describe('axis ticks', () => {
  it('runs from 0 past the largest value', () => {
    expect(axisTicks(540, 120)).toEqual({ max: 600, ticks: [0, 120, 240, 360, 480, 600] })
    expect(axisTicks(0, 500)).toEqual({ max: 500, ticks: [0, 500] })
  })
})
