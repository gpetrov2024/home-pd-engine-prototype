import type { Consent, Patient, Prescription, StaffMember } from '@/contracts/domain'
import { dayToDate } from './dates'

/**
 * THE DEMO CAST (owner: Dylan). Names and situations come from docs/personas.md
 * and must match it exactly.
 */

export const CLINIC_NAME = 'Riverside Home Program'

export const staff = [
  { id: 'staff-nurse', name: 'J. Alvarez', role: 'pd-nurse' },
  { id: 'staff-manager', name: 'L. Li', role: 'clinic-manager' },
  { id: 'staff-tcn', name: 'J. Kim', role: 'transitional-care' },
  { id: 'staff-vantive', name: 'T. Tharitimanont', role: 'vantive-supply-travel' },
] as const satisfies readonly StaffMember[]

export const NURSE_ID = 'staff-nurse'
export const CLINIC_MANAGER_ID = 'staff-manager'

export type PersonaKey =
  'maria' | 'robert' | 'ana' | 'tom' | 'omar' | 'dev' | 'lena' | 'jamal' | 'ben'

export const patientId = (key: PersonaKey) => `p-${key}`

interface RxOptions {
  version?: number
  fillVolumeMl?: number
  targetUfMl?: number
}

function prescription(key: PersonaKey, fromDay: number, opts: RxOptions = {}): Prescription {
  return {
    id: `rx-${key}-${opts.version ?? 1}`,
    patientId: patientId(key),
    effectiveFrom: dayToDate(fromDay),
    plannedMinutes: 540,
    cyclesPerNight: 5,
    fillVolumeMl: opts.fillVolumeMl ?? 2000,
    targetUfMl: opts.targetUfMl ?? 900,
    bagsPerNight: 3,
  }
}

/**
 * Only J. Burnham is named in docs/personas.md. Unnamed care partners use their
 * relationship as the name, so screens can say "Your wife" instead.
 */
interface PersonaSetup {
  key: PersonaKey
  name: string
  ageRange: string
  /** Demo day of the first night on home PD. */
  pdStartDay: number
  carePartner?: Patient['carePartner']
  prescription: Prescription
}

const setups: PersonaSetup[] = [
  {
    key: 'maria',
    name: 'Maria G.',
    ageRange: '55–64',
    pdStartDay: -18, // week 3
    carePartner: { name: 'J. Burnham', relationship: 'Daughter' },
    prescription: prescription('maria', -18),
  },
  {
    key: 'robert',
    name: 'Robert K.',
    ageRange: '65–74',
    pdStartDay: -425, // 14 months
    prescription: prescription('robert', -425, { targetUfMl: 950 }),
  },
  {
    key: 'ana',
    name: 'Ana P.',
    ageRange: '35–44',
    pdStartDay: -243, // 8 months
    carePartner: { name: 'Partner', relationship: 'Partner' },
    prescription: prescription('ana', -243),
  },
  {
    key: 'tom',
    name: 'Tom L.',
    ageRange: '75–84',
    pdStartDay: -730, // 2 years
    carePartner: { name: 'Wife', relationship: 'Wife' },
    prescription: prescription('tom', -730, { targetUfMl: 950 }),
  },
  {
    key: 'omar',
    name: 'Omar F.',
    ageRange: '25–34',
    pdStartDay: -27, // day 27
    carePartner: { name: 'Brother', relationship: 'Brother' },
    prescription: prescription('omar', -27),
  },
  {
    key: 'dev',
    name: 'Dev S.',
    ageRange: '45–54',
    pdStartDay: -42, // day 42
    carePartner: { name: 'Wife', relationship: 'Wife' },
    // Prescription changed on day 35 of PD (demo day -7). See previousPrescriptions.
    prescription: prescription('dev', -7, { version: 2, fillVolumeMl: 2300 }),
  },
  {
    key: 'lena',
    name: 'Lena W.',
    ageRange: '25–34',
    pdStartDay: -8, // day 8
    carePartner: { name: 'Roommate', relationship: 'Roommate' },
    prescription: prescription('lena', -8),
  },
  {
    key: 'jamal',
    name: 'Jamal R.',
    ageRange: '45–54',
    pdStartDay: -63, // day 63
    carePartner: { name: 'Sister', relationship: 'Sister' },
    prescription: prescription('jamal', -63),
  },
  {
    key: 'ben',
    name: 'Ben W.',
    ageRange: '55–64',
    pdStartDay: -85, // day 85, so day 90 is demo day 5
    carePartner: { name: 'Husband', relationship: 'Husband' },
    prescription: prescription('ben', -85),
  },
]

export const pdStartDay: Record<PersonaKey, number> = Object.fromEntries(
  setups.map((s) => [s.key, s.pdStartDay]),
) as Record<PersonaKey, number>

export const patients: Patient[] = setups.map((s) => ({
  id: patientId(s.key),
  name: s.name,
  ageRange: s.ageRange,
  clinicName: CLINIC_NAME,
  nurseId: NURSE_ID,
  pdStartDate: dayToDate(s.pdStartDay),
  therapy: 'APD',
  ...(s.carePartner ? { carePartner: s.carePartner } : {}),
  prescription: s.prescription,
  status: 'active',
}))

/** Prescriptions that are no longer current, so old nights can point at them. */
export const previousPrescriptions: Prescription[] = [prescription('dev', -42)]

export const consents: Consent[] = patients.map((p) => ({
  patientId: p.id,
  shareWithEngine: true,
  shareWithCarePartner: p.carePartner !== undefined,
  updatedOn: p.pdStartDate,
}))
