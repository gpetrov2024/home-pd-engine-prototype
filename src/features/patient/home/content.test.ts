import { describe, expect, it } from 'vitest'
import type { Treatment, TreatmentStatus } from '@/contracts/domain'
import {
  carePartnerLabel,
  chartScale,
  formatDuration,
  formatDurationCompact,
  formatLongDate,
  nightsSummary,
  supplyRunway,
  supplySummary,
  timeAtHome,
} from './content'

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

  it('writes chart durations short', () => {
    expect(formatDuration(540)).toBe('9h')
    expect(formatDuration(380)).toBe('6h 20m')
    expect(formatDuration(45)).toBe('45m')
  })

  it('scales the hours chart with room above the prescribed time', () => {
    const s = chartScale(week('complete', 'short'))
    expect(s.target).toBe(540)
    expect(s.max).toBe(720)
    expect(s.ticks).toEqual([0, 180, 360, 540, 720])
  })

  it('lays out the supply runway in whole weeks', () => {
    const base = { patientId: 'p', asOf: '2026-03-02', items: [], reorderSuggested: false }
    expect(
      supplyRunway({ ...base, daysLeft: 19, nextDeliveryOn: '2026-03-12' }, '2026-03-02'),
    ).toEqual({
      span: 21,
      lastsDays: 19,
      runsOutOn: '2026-03-21',
      deliveryIn: 10,
      shortDays: 0,
    })
    const late = supplyRunway({ ...base, daysLeft: 3, nextDeliveryOn: '2026-03-07' }, '2026-03-02')
    expect(late.shortDays).toBe(2)
    expect(late.span).toBe(14)
    expect(supplyRunway({ ...base, daysLeft: 3 }, '2026-03-02').deliveryIn).toBeNull()
  })

  it('names care partners only when they have a name', () => {
    expect(carePartnerLabel({ name: 'J. Burnham', relationship: 'Daughter' })).toBe('J. Burnham')
    expect(carePartnerLabel({ name: 'Wife', relationship: 'Wife' })).toBe('Your wife')
  })
})

describe('MyPD home text for a care partner', () => {
  it('talks about the patient by first name, not "your" treatments', () => {
    const s = nightsSummary(week('complete', 'short', 'complete'), true, 'Maria')
    expect(s.text).toBe(
      '1 of Maria’s last 3 treatments ended early. That can happen in the first weeks at home. Maria’s nurse may call to see how it’s going.',
    )
  })
})

describe('MyPD home text in Spanish', () => {
  it('writes whole Spanish sentences, with the verb agreeing', () => {
    const s = nightsSummary(
      week('complete', 'complete', 'complete', 'complete', 'short', 'short', 'short'),
      false,
      undefined,
      'es',
    )
    expect(s.headline).toBe('Sus últimos 3 tratamientos terminaron antes de tiempo.')
    const one = nightsSummary(week('complete', 'short', 'complete'), false, undefined, 'es')
    expect(one.headline).toBe('1 de sus últimos 3 tratamientos terminó antes de tiempo.')
  })

  it('speaks about the patient by name to a care partner', () => {
    const s = nightsSummary(week('complete', 'skipped', 'complete'), true, 'Maria', 'es')
    expect(s.headline).toBe('1 de los últimos 3 tratamientos de Maria no se hizo.')
    expect(s.body).toContain('primeras semanas en casa')
  })

  it('counts time at home in Spanish', () => {
    expect(timeAtHome('2026-02-12', '2026-03-02', 'es')).toBe('Semana 3 en casa')
    expect(timeAtHome('2025-01-01', '2026-03-02', 'es')).toBe('14 meses en casa')
    expect(timeAtHome('2024-03-02', '2026-03-02', 'es')).toBe('2 años en casa')
  })

  it('writes dates in Spanish, starting with a capital', () => {
    expect(formatLongDate('2026-03-06', 'es')).toBe('Viernes, 6 de marzo')
  })

  it('translates the seeded relationships and keeps anything else as typed', () => {
    expect(carePartnerLabel({ name: 'Wife', relationship: 'Wife' }, 'es')).toBe('Su esposa')
    expect(carePartnerLabel({ name: 'Tía', relationship: 'Tía' }, 'es')).toBe('Su tía')
  })

  it('says how many days of supplies are left', () => {
    const base = {
      patientId: 'p',
      asOf: '2026-03-02',
      items: [],
      reorderSuggested: false,
      nextDeliveryOn: '2026-03-06',
    }
    expect(supplySummary({ ...base, daysLeft: 12 }, 'es').headline).toBe('Quedan unos 12 días')
    expect(supplySummary({ ...base, daysLeft: 12 }, 'es').delivery).toBe(
      'Próxima entrega: viernes, 6 de marzo.',
    )
  })
})

describe('compact bar labels', () => {
  it('drops the space and the trailing m when there are hours', () => {
    expect(formatDurationCompact(380)).toBe('6h20')
    expect(formatDurationCompact(545)).toBe('9h05')
    expect(formatDurationCompact(540)).toBe('9h')
    expect(formatDurationCompact(45)).toBe('45m')
  })
})
