import type {
  IsoDate,
  NextStepKind,
  Patient,
  RiskLevel,
  RiskReason,
  RiskReasonCode,
  RiskScore,
  SuggestedNextStep,
  SupplyForecast,
  Treatment,
} from '@/contracts/domain'
import { addDaysIso, daysBetween } from './clock'

/**
 * SCORING RULES (owner: engine / Davin) — stands in for the Azure ML risk model.
 *
 * Each rule fits in one sentence and only describes what already happened
 * (no forecasts). A rule that fires adds points; the score is the sum, capped
 * at 100. The fired rules with the most points become the top 3 reasons.
 *
 * New patients (first 90 days on PD) get tighter thresholds, so early skips
 * create a flag within days.
 */

/** The last 7 nights, ending on the scoring date, are what the rules look at. */
export const WINDOW_NIGHTS = 7
/** At most this many nights before the window make up the patient's own baseline. */
export const BASELINE_NIGHTS = 28
/** Fewer baseline nights than this and the fluid removal rule stays quiet. */
export const MIN_BASELINE_NIGHTS = 5
export const NEW_PATIENT_DAYS = 90

export const LEVEL_THRESHOLDS = { high: 60, medium: 25 } as const

/** One row per rule. Shown as-is on the "Under the hood" screen. */
export const RULES = {
  'skipped-treatments': {
    sentence: 'Each skipped night in the last 7 adds 20 points (30 for new patients), up to 60.',
    pointsPerNight: { established: 20, new: 30 },
    max: 60,
  },
  'short-treatments': {
    sentence:
      '3 or more short nights in the last 7 (2 for new patients) add 10 points each, up to 40.',
    minNights: { established: 3, new: 2 },
    pointsPerNight: 10,
    max: 40,
  },
  'uf-down': {
    sentence:
      "Average fluid removal 20% or more below the patient's own baseline (15% for new patients) adds 25 points.",
    minDropPct: { established: 20, new: 15 },
    points: 25,
  },
  'drain-alarms': {
    sentence: '4 or more drain alarms in the last 7 nights (3 for new patients) add 20 points.',
    minAlarms: { established: 4, new: 3 },
    points: 20,
  },
  'alarms-up': {
    sentence: '6 or more other alarms in the last 7 nights (4 for new patients) add 25 points.',
    minAlarms: { established: 6, new: 4 },
    points: 25,
  },
  'low-supplies': {
    sentence: '5 days of supplies or fewer left (7 for new patients) adds 15 points.',
    maxDaysLeft: { established: 5, new: 7 },
    points: 15,
  },
  'late-reorder': {
    sentence:
      'A suggested reorder not yet placed, with 10 days or fewer left (14 for new patients), adds 15 points.',
    maxDaysLeft: { established: 10, new: 14 },
    points: 15,
  },
} as const satisfies Record<RiskReasonCode, { sentence: string } & Record<string, unknown>>

export interface ScoreInput {
  patient: Patient
  /** Any of the patient's nights; the rules pick the ones they need by date. */
  treatments: Treatment[]
  supply?: SupplyForecast
  /** The night being scored. */
  asOf: IsoDate
  /** Set after a prescription change: the baseline starts here instead. */
  baselineFrom?: IsoDate
}

type Tier = 'new' | 'established'

const totalPoints = (fired: Fired[]) =>
  Math.min(
    100,
    fired.reduce((sum, f) => sum + f.points, 0),
  )

interface Fired {
  reason: RiskReason
  points: number
}

export function isNewPatient(patient: Patient, asOf: IsoDate): boolean {
  return daysBetween(patient.pdStartDate, asOf) < NEW_PATIENT_DAYS
}

export function levelFor(score: number): RiskLevel {
  if (score >= LEVEL_THRESHOLDS.high) return 'high'
  if (score >= LEVEL_THRESHOLDS.medium) return 'medium'
  return 'ok'
}

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`

function average(values: number[]): number {
  return values.reduce((sum, v) => sum + v, 0) / values.length
}

export function scorePatient(input: ScoreInput): RiskScore {
  const { patient, treatments, supply, asOf } = input
  const isNew = isNewPatient(patient, asOf)

  const windowStart = addDaysIso(asOf, -(WINDOW_NIGHTS - 1))
  const baselineFrom = [
    input.baselineFrom,
    patient.pdStartDate,
    patient.prescription.effectiveFrom,
    addDaysIso(windowStart, -BASELINE_NIGHTS),
  ]
    .filter((d): d is IsoDate => d !== undefined)
    .reduce((latest, d) => (d > latest ? d : latest))

  const recent = treatments.filter((t) => t.date >= windowStart && t.date <= asOf)
  const baseline = treatments.filter((t) => t.date >= baselineFrom && t.date < windowStart)

  // The same rules, with the thresholds for one tier.
  const firedFor = (tier: Tier): Fired[] => {
    const fired: Fired[] = []

    // Skipped nights
    const skipped = recent.filter((t) => t.status === 'skipped').length
    if (skipped > 0) {
      const rule = RULES['skipped-treatments']
      fired.push({
        points: Math.min(rule.max, skipped * rule.pointsPerNight[tier]),
        reason: {
          code: 'skipped-treatments',
          label: `${plural(skipped, 'skipped treatment')} in 7 days`,
        },
      })
    }

    // Short nights
    const short = recent.filter((t) => t.status === 'short').length
    if (short >= RULES['short-treatments'].minNights[tier]) {
      const rule = RULES['short-treatments']
      fired.push({
        points: Math.min(rule.max, short * rule.pointsPerNight),
        reason: {
          code: 'short-treatments',
          label: `${plural(short, 'short treatment')} in 7 days`,
        },
      })
    }

    // Fluid removal against the patient's own baseline
    const recentUf = recent.filter((t) => t.status !== 'skipped').map((t) => t.ufMl)
    const baselineUf = baseline.filter((t) => t.status !== 'skipped').map((t) => t.ufMl)
    if (recentUf.length > 0 && baselineUf.length >= MIN_BASELINE_NIGHTS) {
      const before = average(baselineUf)
      const dropPct = before > 0 ? Math.round(((before - average(recentUf)) / before) * 100) : 0
      if (dropPct >= RULES['uf-down'].minDropPct[tier]) {
        fired.push({
          points: RULES['uf-down'].points,
          reason: {
            code: 'uf-down',
            label: `Fluid removal down ${dropPct}% vs. the weeks before`,
            detail: `Fluid removal down ${dropPct}% compared with the weeks before`,
          },
        })
      }
    }

    // Alarms
    const drainAlarms = recent.reduce((sum, t) => sum + t.drainAlarms, 0)
    if (drainAlarms >= RULES['drain-alarms'].minAlarms[tier]) {
      fired.push({
        points: RULES['drain-alarms'].points,
        reason: { code: 'drain-alarms', label: `${plural(drainAlarms, 'drain alarm')} in 7 days` },
      })
    }
    const otherAlarms = recent.reduce((sum, t) => sum + t.otherAlarms, 0)
    if (otherAlarms >= RULES['alarms-up'].minAlarms[tier]) {
      fired.push({
        points: RULES['alarms-up'].points,
        reason: { code: 'alarms-up', label: `${plural(otherAlarms, 'cycler alarm')} in 7 days` },
      })
    }

    // Supplies
    if (supply) {
      if (supply.daysLeft <= RULES['low-supplies'].maxDaysLeft[tier]) {
        fired.push({
          points: RULES['low-supplies'].points,
          reason: {
            code: 'low-supplies',
            label: `${plural(supply.daysLeft, 'day')} of supplies left`,
          },
        })
      }
      if (
        supply.reorderSuggested &&
        !supply.nextDeliveryOn &&
        supply.daysLeft <= RULES['late-reorder'].maxDaysLeft[tier]
      ) {
        fired.push({
          points: RULES['late-reorder'].points,
          reason: { code: 'late-reorder', label: 'Reorder not placed yet' },
        })
      }
    }
    return fired
  }

  const fired = firedFor(isNew ? 'new' : 'established')

  // Highest points first; ties keep rule order, so the list is stable.
  fired.sort((a, b) => b.points - a.points)
  const score = totalPoints(fired)

  const level = levelFor(score)
  // Would the usual thresholds have flagged this too? If not, only the tighter
  // first-90-day thresholds did, and the clinic can say so.
  const flaggedOnlyByNewPatientThresholds =
    isNew && level !== 'ok' && levelFor(totalPoints(firedFor('established'))) === 'ok'

  return {
    patientId: patient.id,
    date: asOf,
    score,
    level,
    reasons: fired.slice(0, 3).map((f) => f.reason),
    newPatientThresholds: isNew,
    flaggedOnlyByNewPatientThresholds,
    baselineFrom,
  }
}

/** Phone first: most reasons start with a call. Wording only, the nurse decides. */
const NEXT_STEPS: Record<RiskReasonCode, { kind: NextStepKind; text: string }> = {
  'skipped-treatments': { kind: 'call', text: 'Call to check on the treatment routine' },
  'short-treatments': { kind: 'call', text: 'Call to check on the treatment routine' },
  'uf-down': { kind: 'prescription-review', text: 'Review the prescription with the nephrologist' },
  'drain-alarms': { kind: 'retraining', text: 'Call and offer a refresher on drain setup' },
  'alarms-up': { kind: 'call', text: 'Call to talk through the recent alarms' },
  'low-supplies': { kind: 'call', text: 'Call to help place a supply reorder' },
  'late-reorder': { kind: 'call', text: 'Call to help place a supply reorder' },
}

export function suggestNextStep(score: RiskScore): SuggestedNextStep {
  const top = score.reasons[0]
  return top ? NEXT_STEPS[top.code] : { kind: 'call', text: 'Call to check in' }
}
