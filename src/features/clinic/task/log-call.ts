import type { NextStepKind, OutcomeAction, OutcomeResult } from '@/contracts/domain'
import type { OutcomeRequest } from '@/mocks/api'
import type { Option } from './form-parts'

/** What the Log call form collects, and the checks before it saves (J1-B2-c). */

export type Reached = OutcomeRequest['reached']
type LoggedAction = Exclude<OutcomeAction, 'not-at-risk'>

export interface LogCallValues {
  action?: LoggedAction
  reached?: Reached
  result?: OutcomeResult
  followed?: 'yes' | 'no'
  whyNot: string
  note: string
}

export const ACTION_OPTIONS: Option<LoggedAction>[] = [
  { value: 'called', label: 'Called' },
  { value: 'left-message', label: 'Left a message' },
  // For patients who can't take a call: a MyPD message or a text that points to one.
  { value: 'texted', label: 'Messaged or texted' },
  { value: 'retraining-booked', label: 'Booked retraining' },
  { value: 'prescription-review', label: 'Started a prescription review' },
  { value: 'referred', label: 'Referred' },
]

export const REACHED_OPTIONS: Option<Reached>[] = [
  { value: 'patient', label: 'The patient' },
  { value: 'care-partner', label: 'Their care partner' },
  { value: 'no-one', label: 'No one' },
]

export const RESULT_OPTIONS: Option<OutcomeResult>[] = [
  { value: 'back-on-track', label: 'Back on track' },
  { value: 'follow-up-needed', label: 'Needs a follow-up' },
  { value: 'no-change', label: 'No change' },
]

export const FOLLOWED_OPTIONS: Option<'yes' | 'no'>[] = [
  { value: 'yes', label: 'Yes' },
  { value: 'no', label: 'No, I did something else' },
]

/** Starts on the action that matches the suggestion, so the usual case is one less tap. */
const ACTION_FOR_STEP: Record<NextStepKind, LoggedAction> = {
  call: 'called',
  retraining: 'retraining-booked',
  'prescription-review': 'prescription-review',
  referral: 'referred',
}

export function startingValues(kind: NextStepKind): LogCallValues {
  return { action: ACTION_FOR_STEP[kind], whyNot: '', note: '' }
}

export type LogCallErrors = Partial<
  Record<'action' | 'reached' | 'result' | 'followed' | 'whyNot', string>
>

/** The order fields appear in, so focus goes to the first one with a problem. */
export const FIELD_ORDER = ['action', 'reached', 'result', 'followed', 'whyNot'] as const

export function checkLogCall(
  values: LogCallValues,
  taskId: string,
  nurseId: string,
): { errors: LogCallErrors; request?: OutcomeRequest } {
  const errors: LogCallErrors = {}
  if (!values.action) errors.action = 'Choose what you did.'
  if (!values.reached) errors.reached = 'Choose who you reached, or “No one”.'
  if (!values.result) errors.result = 'Choose what happened.'
  if (!values.followed) errors.followed = 'Choose whether you followed the suggestion.'
  const whyNot = values.whyNot.trim()
  if (values.followed === 'no' && !whyNot) {
    errors.whyNot = 'Add a few words on what you did instead. The engine learns from it.'
  }
  const { action, reached, result, followed } = values
  if (Object.keys(errors).length > 0 || !action || !reached || !result || !followed) {
    return { errors }
  }
  const note = values.note.trim()
  return {
    errors,
    request: {
      taskId,
      loggedBy: nurseId,
      action,
      reached,
      result,
      followedSuggestion: followed === 'yes',
      ...(followed === 'no' && { whyNotFollowed: whyNot }),
      ...(note && { note }),
    },
  }
}
