import { describe, expect, it } from 'vitest'
import type { Treatment, TreatmentStatus } from '@/contracts/domain'
import { carePartnerLabel, initials, nightsSummary, supplySummary, timeAtHome } from './content'

const night = (status: TreatmentStatus, i: number): Treatment => ({
  id: `t-${i}`,
  patientId: 'p-test',
  date: `2026-03-0${i + 1}`,
  status,
  prescriptionId: 'rx',
  plannedMinutes: 540,
  actualMinutes: status === 'complete' ? 540 : status === 'short' ? 380 : 0,
  ufMl: status === 'skipped' ? 0 : 800,
  drainAlarms: 0,
  otherAlarms: 0,
})
const week = (...s: TreatmentStatus[]) => s.map(night)

describe('MyPD home text', () => {
  it('says the last few ended early when they are the most recent nights', () => {
    const s = nightsSummary(
      week('complete', 'complete', 'complete', 'complete', 'short', 'short', 'short'),
      true,
    )
    expect(s.missed).toBe(3)
    expect(s.text).toMatch(/^Your last 3 treatments ended early\. That can happen while you’re/)
  })

  it('counts early and skipped nights without blame', () => {
    const s = nightsSummary(
      week('short', 'complete', 'skipped', 'complete', 'short', 'complete', 'complete'),
      false,
    )
    expect(s.text).toMatch(/^2 of your last 7 treatments ended early, and 1 didn’t happen\./)
    expect(s.text).not.toMatch(/fail|forgot|should/i)
  })

  it('needs no check-in when every night went the full time', () => {
    expect(nightsSummary(week('complete', 'complete'), true)).toEqual({
      missed: 0,
      text: 'All 2 of your treatments went the full time.',
      headline: 'All 2 of your treatments went the full time.',
      body: '',
    })
  })

  it('splits the summary into what happened and what comes next for the status card', () => {
    const s = nightsSummary(week('complete', 'short', 'complete', 'short'), true)
    expect(s.headline).toBe('2 of your last 4 treatments ended early.')
    expect(s.body).toMatch(/^That can happen .* Your nurse may call/)
    expect(s.text).toBe(`${s.headline} ${s.body}`)
  })

  it('describes time at home in plain terms', () => {
    expect(timeAtHome('2026-02-12', '2026-03-02')).toBe('Week 3 at home')
    expect(timeAtHome('2025-01-01', '2026-03-02')).toBe('14 months at home')
    expect(timeAtHome('2024-03-02', '2026-03-02')).toBe('2 years at home')
  })

  it('flags a late reorder and keeps "1 day" singular', () => {
    const s = supplySummary({
      patientId: 'p',
      asOf: '2026-03-03',
      items: [],
      daysLeft: 1,
      reorderSuggested: true,
    })
    expect(s.headline).toBe('About 1 day left')
    expect(s.statusLabel).toBe('Time to reorder')
    expect(s.detail).toMatch(/^No delivery is booked yet\./)
    expect(s.delivery).toBe('No delivery is booked yet.')
  })

  it('names care partners only when they have a name', () => {
    expect(carePartnerLabel({ name: 'J. Burnham', relationship: 'Daughter' })).toBe('J. Burnham')
    expect(carePartnerLabel({ name: 'Wife', relationship: 'Wife' })).toBe('Your wife')
  })

  it('makes initials for the account button', () => {
    expect(initials('Maria G.')).toBe('MG')
  })
})

describe('MyPD home text for a care partner', () => {
  it('talks about the patient, not "your" treatments', () => {
    const s = nightsSummary(week('complete', 'short', 'complete'), true, true)
    expect(s.text).toBe(
      '1 of the last 3 treatments ended early. That can happen in the first weeks at home. The nurse may call to see how it’s going.',
    )
  })
})
