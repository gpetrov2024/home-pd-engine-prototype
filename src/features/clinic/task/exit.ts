import type { ExitReasonCode } from '@/contracts/domain'
import type { ExitRequest } from '@/mocks/api'
import type { Option } from './form-parts'

/** Recording that a patient left home PD (J2-X-a, #43). The coded reason labels the model. */

export const EXIT_OPTIONS: Option<ExitReasonCode>[] = [
  { value: 'in-center-hd', label: 'Moved to in-center hemodialysis' },
  { value: 'transplant', label: 'Kidney transplant' },
  { value: 'death', label: 'Deceased' },
  { value: 'other', label: 'Other reason' },
]

export const EXIT_REASON_ERROR = 'Choose a reason for the exit.'
export const EXIT_NOTE_ERROR = 'Add a short note about the reason.'

export interface ExitErrors {
  reason?: string
  note?: string
}

/** The check before an exit saves. A note is needed only for "Other reason". */
export function checkExit(
  reason: ExitReasonCode | undefined,
  note: string,
  patientId: string,
  nurseId: string,
): { errors: ExitErrors; request?: ExitRequest } {
  const text = note.trim()
  const errors: ExitErrors = {}
  if (!reason) errors.reason = EXIT_REASON_ERROR
  if (reason === 'other' && !text) errors.note = EXIT_NOTE_ERROR
  if (!reason || errors.note) return { errors }
  return {
    errors,
    request: { patientId, reason, recordedBy: nurseId, ...(text ? { note: text } : {}) },
  }
}

/** "Moved to in-center hemodialysis", for showing an exit already on file. */
export function exitLabel(reason: ExitReasonCode): string {
  return EXIT_OPTIONS.find((o) => o.value === reason)?.label ?? 'Other reason'
}
