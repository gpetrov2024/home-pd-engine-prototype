import { describe, expect, it } from 'vitest'
import { fiveDayStatus } from './five-day-clock'

const created = '2026-03-02' // dueOn is 2026-03-07
const on = (d: string) => new Date(`${d}T12:00:00`)

describe('fiveDayStatus', () => {
  it('is day 1 on the day the task is created', () => {
    expect(fiveDayStatus(created, on('2026-03-02'))).toEqual({ day: 1, overdueBy: 0 })
  })
  it('is day 1 the day after too', () => {
    expect(fiveDayStatus(created, on('2026-03-03'))).toEqual({ day: 1, overdueBy: 0 })
  })
  it('is day 5 on dueOn, not overdue', () => {
    expect(fiveDayStatus(created, on('2026-03-07'))).toEqual({ day: 5, overdueBy: 0 })
  })
  it('counts days past dueOn as overdue', () => {
    expect(fiveDayStatus(created, on('2026-03-08'))).toEqual({ day: 5, overdueBy: 1 })
    expect(fiveDayStatus(created, on('2026-03-10'))).toEqual({ day: 5, overdueBy: 3 })
  })
})
