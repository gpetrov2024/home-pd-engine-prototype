import {
  callProgress,
  clockState,
  matchesFilter,
  parseRiskListSearch,
  patientContext,
  rankRows,
  reasonLines,
} from './rows'
import { SAMPLE_ROWS, SAMPLE_TODAY } from './test-rows'

const byName = (name: string) => {
  const row = SAMPLE_ROWS.find((r) => r.patient.name === name)
  if (!row) throw new Error(`No sample row for ${name}`)
  return row
}
const ranked = () => rankRows(SAMPLE_ROWS, SAMPLE_TODAY).map((r) => r.patient.name)

describe('risk list rows', () => {
  it('ranks by risk, then by days left on the 5-day clock', () => {
    expect(ranked()).toEqual([
      'Maria G.', // high, day 2
      'Omar F.', // high, day 1, higher score
      'Robert K.', // high, day 1
      'Tom L.', // medium, overdue
      'Dev S.',
      'Ana P.',
      'Jamal R.',
    ])
  })

  it('describes how long each patient has been on PD', () => {
    expect(patientContext(byName('Maria G.'), SAMPLE_TODAY)).toBe('New, day 21 of 90')
    expect(patientContext(byName('Robert K.'), SAMPLE_TODAY)).toBe('14 months on PD')
    expect(patientContext(byName('Tom L.'), SAMPLE_TODAY)).toBe('2 years on PD')
  })

  it('counts the 5-day clock from the day the task was created', () => {
    expect(clockState(byName('Maria G.'), SAMPLE_TODAY)).toEqual({ day: 2, overdueBy: 0 })
    expect(clockState(byName('Tom L.'), SAMPLE_TODAY)).toEqual({ day: 5, overdueBy: 1 })
  })

  it('filters to new patients and overdue tasks', () => {
    const names = (filter: 'all' | 'new' | 'overdue') =>
      rankRows(SAMPLE_ROWS, SAMPLE_TODAY)
        .filter((row) => matchesFilter(row, filter, SAMPLE_TODAY))
        .map((row) => row.patient.name)
    expect(names('all')).toHaveLength(7)
    expect(names('new')).toEqual(['Maria G.', 'Omar F.', 'Dev S.', 'Jamal R.'])
    expect(names('overdue')).toEqual(['Tom L.'])
  })

  it('shows the top reason, then up to 2 more on an "Also:" line', () => {
    expect(reasonLines(byName('Maria G.'))).toEqual({
      main: '3 short treatments in the last 7 days',
      also: 'fluid removal down 20% vs. her first 2 weeks, drain alarms: 4 this week',
      baselineReset: false,
    })
    expect(reasonLines(byName('Omar F.')).also).toBeNull()
    expect(reasonLines(byName('Dev S.')).baselineReset).toBe(true)
  })
})

describe('risk list URL', () => {
  it('reads only known filters from the URL', () => {
    expect(parseRiskListSearch({ filter: 'overdue' })).toEqual({ filter: 'overdue' })
    expect(parseRiskListSearch({ filter: 'all' })).toEqual({})
    expect(parseRiskListSearch({ filter: 'nonsense' })).toEqual({})
  })

  it('reads a preview state, and ignores unknown ones', () => {
    expect(parseRiskListSearch({ state: 'empty', filter: 'new' })).toEqual({
      filter: 'new',
      state: 'empty',
    })
    expect(parseRiskListSearch({ state: 'broken' })).toEqual({})
  })
})

describe('call count', () => {
  it('says how many calls are done and what is left', () => {
    expect(callProgress(SAMPLE_ROWS)).toEqual({
      headline: '1 of 7 calls done today',
      detail: '6 not started',
    })
  })

  it('leaves out what is zero, and handles an empty list', () => {
    const allDone = SAMPLE_ROWS.map((row) => ({
      ...row,
      call: { state: 'done' as const, on: '2026-12-01' },
    }))
    expect(callProgress(allDone)).toEqual({ headline: '7 of 7 calls done today', detail: null })
    expect(callProgress([])).toEqual({ headline: 'No calls on your list today', detail: null })
    expect(callProgress(SAMPLE_ROWS.slice(0, 1)).headline).toBe('0 of 1 call done today')
  })
})
