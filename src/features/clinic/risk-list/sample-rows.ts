import type { IsoDate } from '@/contracts/domain'
import type { TreatmentStatus } from '@/contracts/domain'
import type { RiskListRow } from './rows'

/**
 * STAND-IN DATA until the mock data services land (#28, Davin) with the seed
 * data (#27, Dylan). Copied from the Figma hero screen so the layout can be
 * built now. Delete this file once the screen loads rows from the mock API.
 */

/** Stand-in for the simulation clock's date. Tuesday, December 1. */
export const SAMPLE_TODAY: IsoDate = '2026-12-01'
export const SAMPLE_NURSE_ID = 'staff-j-alvarez'
export const SAMPLE_NOT_FLAGGED = { count: 15, example: 'Lena W.', total: 22 }
/** The most flags one nurse gets in a week. */
export const SAMPLE_FLAG_LIMIT = 10
/** Stand-in for the staff list, matching L. Li in docs/personas.md. */
export const SAMPLE_STAFF: Record<string, { name: string; role: string }> = {
  'staff-manager': { name: 'L. Li', role: 'clinic manager' },
}

const C: TreatmentStatus = 'complete'
const S: TreatmentStatus = 'short'
const K: TreatmentStatus = 'skipped'
const N = null

export const SAMPLE_ROWS: RiskListRow[] = [
  {
    patient: { id: 'maria-g', name: 'Maria G.', pdStartDate: '2026-11-10', therapy: 'APD' },
    score: {
      score: 91,
      level: 'high',
      baselineFrom: '2026-11-10',
      reasons: [
        { code: 'short-treatments', label: '3 short treatments in the last 7 days' },
        { code: 'uf-down', label: 'Fluid removal down 20% vs. her first 2 weeks' },
        { code: 'drain-alarms', label: 'Drain alarms: 4 this week' },
      ],
    },
    task: {
      id: 'task-maria-g',
      createdOn: '2026-11-29',
      status: 'open',
      suggestedNextStep: { kind: 'call', text: 'Call for a technique check on the drain alarms' },
    },
    call: { state: 'not-started' },
    nights: [C, C, C, C, C, C, C, C, S, C, S, C, C, S],
  },
  {
    patient: { id: 'omar-f', name: 'Omar F.', pdStartDate: '2026-11-04', therapy: 'APD' },
    score: {
      score: 84,
      level: 'high',
      baselineFrom: '2026-11-04',
      reasons: [{ code: 'skipped-treatments', label: '2 skipped treatments in the last 7 days' }],
    },
    task: {
      id: 'task-omar-f',
      createdOn: '2026-12-01',
      status: 'open',
      suggestedNextStep: { kind: 'call', text: 'Call to check on the treatment routine' },
    },
    call: { state: 'no-answer', at: '2026-12-01T09:05:00' },
    nights: [C, C, C, C, C, C, C, C, K, C, C, K, C, C],
  },
  {
    patient: { id: 'robert-k', name: 'Robert K.', pdStartDate: '2025-10-01', therapy: 'APD' },
    score: {
      score: 80,
      level: 'high',
      baselineFrom: '2025-10-01',
      reasons: [
        { code: 'skipped-treatments', label: '2 skipped treatments in the last 7 days' },
        { code: 'drain-alarms', label: 'Drain alarms: 9 this week vs. 2 last week' },
      ],
    },
    task: {
      id: 'task-robert-k',
      createdOn: '2026-11-30',
      status: 'open',
      suggestedNextStep: { kind: 'call', text: 'Call about the skipped treatments and alarms' },
    },
    call: { state: 'not-started' },
    nights: [C, C, C, C, C, C, C, K, C, C, C, K, C, C],
  },
  {
    patient: { id: 'tom-l', name: 'Tom L.', pdStartDate: '2024-12-01', therapy: 'APD' },
    score: {
      score: 68,
      level: 'medium',
      baselineFrom: '2024-12-01',
      reasons: [{ code: 'uf-down', label: 'Fluid removal down 15% vs. 4 weeks ago' }],
    },
    task: {
      id: 'task-tom-l',
      createdOn: '2026-11-25',
      status: 'escalated',
      escalatedOn: '2026-11-30',
      escalatedTo: 'staff-manager',
      suggestedNextStep: { kind: 'call', text: 'Call to review the fluid removal trend' },
    },
    call: { state: 'not-started' },
    nights: [C, C, C, C, C, C, C, C, C, C, C, C, C, C],
  },
  {
    patient: { id: 'dev-s', name: 'Dev S.', pdStartDate: '2026-10-20', therapy: 'APD' },
    score: {
      score: 62,
      level: 'medium',
      baselineFrom: '2026-11-26',
      reasons: [{ code: 'alarms-up', label: 'Alarms up since the prescription change 5 days ago' }],
    },
    prescriptionChangedOn: '2026-11-26',
    task: {
      id: 'task-dev-s',
      createdOn: '2026-12-01',
      status: 'open',
      suggestedNextStep: {
        kind: 'prescription-review',
        text: 'Consider a prescription review with the nephrologist',
      },
    },
    call: { state: 'not-started' },
    nights: [C, C, C, C, C, C, C, C, C, C, C, C, C, C],
  },
  {
    patient: { id: 'ana-p', name: 'Ana P.', pdStartDate: '2026-04-01', therapy: 'APD' },
    score: {
      score: 58,
      level: 'medium',
      baselineFrom: '2026-04-01',
      reasons: [
        { code: 'late-reorder', label: 'Reorder 6 days late' },
        { code: 'skipped-treatments', label: '1 skipped treatment in the last 7 days' },
      ],
    },
    task: {
      id: 'task-ana-p',
      createdOn: '2026-12-01',
      status: 'open',
      suggestedNextStep: { kind: 'call', text: 'Call to check supplies on hand' },
    },
    call: { state: 'done', at: '2026-12-01T09:40:00' },
    nights: [C, C, C, C, C, C, C, C, C, C, K, C, C, C],
  },
  {
    patient: { id: 'jamal-r', name: 'Jamal R.', pdStartDate: '2026-09-29', therapy: 'APD' },
    score: {
      score: 55,
      level: 'medium',
      baselineFrom: '2026-09-29',
      reasons: [
        { code: 'late-reorder', label: 'Reorder 4 days late' },
        { code: 'low-supplies', label: 'Low stock reported by patient' },
      ],
    },
    task: {
      id: 'task-jamal-r',
      createdOn: '2026-12-01',
      status: 'open',
      suggestedNextStep: { kind: 'call', text: 'Call to confirm supplies and the next reorder' },
    },
    call: { state: 'not-started' },
    nights: [C, C, C, C, C, C, C, C, C, C, C, C, C, N],
  },
]
