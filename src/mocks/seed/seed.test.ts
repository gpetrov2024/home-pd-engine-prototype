import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { RiskLevel, RiskReasonCode } from '@/contracts/domain'
import {
  ConsentSchema,
  PatientSchema,
  PrescriptionSchema,
  StaffMemberSchema,
  SupplyForecastSchema,
  TreatmentSchema,
} from '@/contracts/schemas'
import { DEMO_START_DATE } from '@/engine/clock'
import { setEngineData } from '@/engine/data'
import { emit } from '@/engine/events'
import { scorePatient } from '@/engine/scoring'
import { useSimulation } from '@/engine/simulation'
import { useEngine } from '@/engine/store'
import {
  consents,
  dayToDate,
  LAST_SEED_DAY,
  patientId,
  patients,
  previousPrescriptions,
  SEED_START_DATE,
  seedEngineData,
  staff,
  supplyForecast,
  treatmentsByPatient,
  type PersonaKey,
} from '.'

/**
 * Checks each persona gets the flag docs/personas.md says it should, using the
 * engine's own scoring rules, on day 1 (the first night the presenter moves to).
 */
const expected: Record<PersonaKey, { level: RiskLevel; reasons: RiskReasonCode[] }> = {
  maria: { level: 'high', reasons: ['short-treatments', 'uf-down', 'drain-alarms'] },
  robert: { level: 'high', reasons: ['skipped-treatments', 'drain-alarms'] },
  ana: { level: 'medium', reasons: ['skipped-treatments', 'late-reorder'] },
  tom: { level: 'medium', reasons: ['uf-down'] },
  omar: { level: 'high', reasons: ['skipped-treatments'] },
  dev: { level: 'medium', reasons: ['alarms-up'] },
  lena: { level: 'ok', reasons: [] },
  jamal: { level: 'medium', reasons: ['low-supplies', 'late-reorder'] },
  ben: { level: 'ok', reasons: [] },
}
const keys = Object.keys(expected) as PersonaKey[]

function score(key: PersonaKey, day: number) {
  const id = patientId(key)
  const patient = patients.find((p) => p.id === id)
  if (!patient) throw new Error(`No patient ${id}`)
  return scorePatient({
    patient,
    treatments: seedEngineData.treatments(id),
    supply: supplyForecast(id, dayToDate(day)),
    asOf: dayToDate(day),
  })
}

describe('seed data', () => {
  it('starts on the same day as the engine', () => {
    expect(SEED_START_DATE).toBe(DEMO_START_DATE)
  })

  it('matches the shared schemas', () => {
    staff.forEach((s) => StaffMemberSchema.parse(s))
    patients.forEach((p) => PatientSchema.parse(p))
    previousPrescriptions.forEach((rx) => PrescriptionSchema.parse(rx))
    consents.forEach((c) => ConsentSchema.parse(c))
    for (const p of patients) {
      treatmentsByPatient[p.id]?.forEach((t) => TreatmentSchema.parse(t))
      for (let day = -5; day <= LAST_SEED_DAY; day++) {
        SupplyForecastSchema.parse(supplyForecast(p.id, dayToDate(day)))
      }
    }
  })

  it('has one night per day from the start of PD, with no gaps', () => {
    for (const p of patients) {
      const dates = (treatmentsByPatient[p.id] ?? []).map((t) => t.date)
      expect(new Set(dates).size).toBe(dates.length)
      expect(dates.at(-1)).toBe(dayToDate(LAST_SEED_DAY))
    }
  })

  it('is the same on every load', async () => {
    const before = JSON.stringify(treatmentsByPatient)
    vi.resetModules()
    const again = await import('./treatments')
    expect(JSON.stringify(again.treatmentsByPatient)).toBe(before)
  })

  it.each(keys)('%s gets the expected risk level and reasons on day 1', (key) => {
    const s = score(key, 1)
    expect(s.level).toBe(expected[key].level)
    expect(s.reasons.map((r) => r.code)).toEqual(expected[key].reasons)
  })

  it('Dev S. settles to on track a few nights after the prescription change', () => {
    expect(score('dev', 4).level).toBe('ok')
  })
})

describe('seed data through the nightly run', () => {
  beforeEach(() => {
    setEngineData(seedEngineData)
    emit('demo.reset', {})
  })

  it('moving forward one night flags the 7 at-risk personas, and not Lena W. or Ben W.', () => {
    useSimulation.getState().advanceOneNight()
    const flagged = useEngine.getState().flags.map((f) => f.patientId)
    expect(flagged.sort()).toEqual(
      keys
        .filter((k) => expected[k].level !== 'ok')
        .map(patientId)
        .sort(),
    )
  })
})
