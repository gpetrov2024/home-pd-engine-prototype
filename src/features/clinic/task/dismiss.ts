import type { OutcomeRequest } from '@/mocks/api'

/** The check before a "not at risk" dismissal saves (J1-B2-d). */

export const REASON_ERROR = 'Add a short reason, for example “On holiday, treating as planned”.'

export function checkDismissal(
  reason: string,
  taskId: string,
  nurseId: string,
): { error?: string; request?: OutcomeRequest } {
  const text = reason.trim()
  if (!text) return { error: REASON_ERROR }
  return {
    request: {
      taskId,
      loggedBy: nurseId,
      action: 'not-at-risk',
      // Nobody was called: the nurse judged the flag from what they already know.
      reached: 'no-one',
      result: 'no-change',
      followedSuggestion: false,
      whyNotFollowed: text,
      notAtRiskReason: text,
    },
  }
}
