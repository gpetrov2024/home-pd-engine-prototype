import type { CareMessage, ContactPreference } from '@/contracts/domain'
import { MESSAGE_MAX } from '@/contracts/schemas'

/**
 * Words on the MyPD messages screen (owner: Dylan). Plain language, about a 6th
 * to 8th grade reading level. Never promises how fast someone replies.
 */

export { MESSAGE_MAX }

/** Short starts for the most common reasons someone can't talk on the phone. They fill the box, they don't send. */
export const QUICK_STARTS = [
  'I can’t talk on the phone right now.',
  'Please text me instead of calling.',
  'Please call me back later today.',
] as const

export const PREFERENCE_OPTIONS: readonly {
  value: ContactPreference
  label: string
  hint: string
}[] = [
  {
    value: 'call',
    label: 'Phone call',
    hint: 'Your nurse calls the number your clinic has for you.',
  },
  {
    value: 'text',
    label: 'Text message',
    hint: 'We text you when there’s a new message here. To keep it private, the text doesn’t include the message.',
  },
  {
    value: 'mypd',
    label: 'Message in MyPD only',
    hint: 'You’ll see new messages when you open MyPD.',
  },
]

export function preferenceLabel(preference: ContactPreference): string {
  return PREFERENCE_OPTIONS.find((o) => o.value === preference)?.label ?? 'Phone call'
}

export type MessageError = 'empty' | 'too-long'

export function checkMessage(body: string): MessageError | null {
  const text = body.trim()
  if (text.length === 0) return 'empty'
  if (text.length > MESSAGE_MAX) return 'too-long'
  return null
}

export const MESSAGE_ERRORS: Record<MessageError, string> = {
  empty: 'Write a message first.',
  'too-long': `Keep your message under ${MESSAGE_MAX} characters.`,
}

export const SEND_FAILED =
  'We couldn’t send your message. It’s still in the box, so you can try again.'

/** "You", or the care partner's or nurse's name, for the line above each message. */
export function authorLabel(message: CareMessage, viewerIs: 'patient' | 'care-partner'): string {
  if (message.from === viewerIs) return 'You'
  if (message.from === 'nurse') return `${message.authorName}, your care team`
  return message.authorName
}

const SHORT_DAY = new Intl.DateTimeFormat('en-US', {
  weekday: 'short',
  month: 'short',
  day: 'numeric',
  timeZone: 'UTC',
})

/** "Today", "Yesterday" or "Tue, Mar 3". */
export function dayLabel(date: string, today: string): string {
  if (date === today) return 'Today'
  const diff = Math.round((Date.parse(today) - Date.parse(date)) / 86_400_000)
  if (diff === 1) return 'Yesterday'
  return SHORT_DAY.format(new Date(date))
}
