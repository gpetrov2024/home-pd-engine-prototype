import type { Patient, Treatment, TreatmentStatus } from '@/contracts/domain'
import { addDaysIso, DEMO_START_DATE } from '../clock'
import type { EngineData } from '../data'

/**
 * TEST FIXTURE ONLY (owner: engine / Davin). Not the demo seed: Dylan's seed
 * data (#27) is the source of truth for personas. This mirrors Maria G.'s and
 * Lena W.'s stories closely enough to test the rules.
 */

const prescription = (patientId: string, effectiveFrom: string) => ({
  id: `rx-${patientId}`,
  patientId,
  effectiveFrom,
  plannedMinutes: 540,
  cyclesPerNight: 5,
  fillVolumeMl: 2000,
  targetUfMl: 900,
  bagsPerNight: 3,
})

export const maria: Patient = {
  id: 'p-maria',
  name: 'Maria G.',
  ageRange: '55–64',
  clinicName: 'Riverside Home Program',
  nurseId: 'staff-nurse',
  pdStartDate: addDaysIso(DEMO_START_DATE, -18), // week 3 by day 1
  therapy: 'APD',
  carePartner: { name: 'J. Burnham', relationship: 'Daughter' },
  prescription: prescription('p-maria', addDaysIso(DEMO_START_DATE, -18)),
  status: 'active',
}

export const lena: Patient = {
  ...maria,
  id: 'p-lena',
  name: 'Lena W.',
  ageRange: '35–44',
  carePartner: undefined,
  pdStartDate: addDaysIso(DEMO_START_DATE, -7),
  prescription: prescription('p-lena', addDaysIso(DEMO_START_DATE, -7)),
}

export function night(
  patientId: string,
  day: number,
  status: TreatmentStatus,
  ufMl: number,
  drainAlarms = 0,
  otherAlarms = 0,
): Treatment {
  return {
    id: `t-${patientId}-${day}`,
    patientId,
    date: addDaysIso(DEMO_START_DATE, day),
    status,
    prescriptionId: `rx-${patientId}`,
    plannedMinutes: 540,
    actualMinutes: status === 'complete' ? 540 : status === 'short' ? 380 : 0,
    ufMl: status === 'skipped' ? 0 : ufMl,
    drainAlarms,
    otherAlarms,
  }
}

/** Steady first two weeks, then drifting. Day 1 tips her into high risk. */
export const mariaNights: Treatment[] = [
  ...Array.from({ length: 12 }, (_, i) => night('p-maria', -18 + i, 'complete', 900)),
  night('p-maria', -6, 'complete', 760),
  night('p-maria', -5, 'short', 700, 1),
  night('p-maria', -4, 'complete', 720),
  night('p-maria', -3, 'complete', 740, 1),
  night('p-maria', -2, 'short', 680),
  night('p-maria', -1, 'complete', 700),
  night('p-maria', 0, 'complete', 660),
  // Day 1: the night the presenter moves forward to.
  night('p-maria', 1, 'short', 640, 2),
]

export const lenaNights: Treatment[] = Array.from({ length: 9 }, (_, i) =>
  night('p-lena', -7 + i, 'complete', 880),
)

export const fixtureData: EngineData = {
  patients: () => [maria, lena],
  treatments: (id) => (id === maria.id ? mariaNights : id === lena.id ? lenaNights : []),
  clinicManagerId: 'staff-manager',
}
