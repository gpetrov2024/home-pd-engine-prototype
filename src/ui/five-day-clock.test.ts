import { describe, expect, it } from 'vitest'
import { fiveDayStatus } from './five-day-clock'

const created = '2026-03-02T09:00:00Z'
const on = (d: string) => new Date(`${d}T12:00:00`)

describe('fiveDayStatus', () => {
  it('is day 1 on the day the task is created', () => {
    expect(fiveDayStatus(created, on('2026-03-02'))).toEqual({ day: 1, overdueBy: 0 })
  })
  it('is day 5 on the due day', () => {
    expect(fiveDayStatus(created, on('2026-03-06'))).toEqual({ day: 5, overdueBy: 0 })
  })
  it('counts days past day 5 as overdue', () => {
    expect(fiveDayStatus(created, on('2026-03-07'))).toEqual({ day: 5, overdueBy: 1 })
    expect(fiveDayStatus(created, on('2026-03-09'))).toEqual({ day: 5, overdueBy: 3 })
  })
})
