import type { NewPatientRow } from './load'

/** "Day 27 of 90" */
export const dayText = (day: number) => `Day ${day} of 90`

/** What to say instead of reasons, when there are none to show. */
export function statusText(row: NewPatientRow): string | null {
  if (row.status === 'not-scored-yet')
    return 'Not scored yet. The first score comes after tonight’s treatment.'
  if (row.status === 'exited') return 'Left home PD. No longer scored.'
  if (row.status === 'consent-withdrawn') return 'Stopped sharing data. No longer scored.'
  if (row.reasons.length === 0)
    return row.level === 'ok' ? 'Nothing flagged so far' : 'No reasons recorded'
  return null
}

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`

/** "5 new patients" */
export const totalText = (n: number) => plural(n, 'new patient', 'new patients')

/** "1 flagged early" */
export const earlyText = (n: number) => `${n} flagged early`

/** "2 patients" for a stage heading, read out after the label. */
export const stageCountText = (n: number) => plural(n, 'patient', 'patients')

/**
 * The early flag label. When the engine says only the tighter first-90-day
 * thresholds raised the flag, the label says so. Otherwise it says what is
 * known: flagged in the first 90 days.
 */
export const EARLY_FLAG_LABEL = 'Flagged early, first 90 days'
export const TIGHTER_ONLY_LABEL = 'Flagged early by the first-90-day checks only'

export const earlyFlagLabel = (onlyTighterThresholds: boolean) =>
  onlyTighterThresholds ? TIGHTER_ONLY_LABEL : EARLY_FLAG_LABEL
