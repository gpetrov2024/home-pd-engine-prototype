import type { ContactPreference } from '@/contracts/domain'

/** Words on the clinic messages screens (owner: Theo). */

/** "Prefers a text message", for the Contact section and the inbox. */
export function preferenceText(preference: ContactPreference): string {
  switch (preference) {
    case 'call':
      return 'Prefers a phone call'
    case 'text':
      return 'Prefers a text message'
    case 'mypd':
      return 'Prefers MyPD messages only'
  }
}

/** What happens when the nurse sends a reply, by the patient's choice. */
export function replyHint(preference: ContactPreference, firstName: string): string {
  switch (preference) {
    case 'text':
      return `${firstName} gets a text saying a message is waiting in MyPD. The text doesn’t include your message.`
    case 'mypd':
      return `${firstName} sees your reply the next time they open MyPD.`
    case 'call':
      return `${firstName} prefers a phone call. Your reply also shows in MyPD.`
  }
}

export const REPLY_EMPTY = 'Write a reply first.'
export const REPLY_FAILED = 'Your reply wasn’t sent. It’s still in the box, so you can try again.'

/** "Maria" from "Maria G.". */
export function firstName(name: string): string {
  return name.split(' ')[0] ?? name
}
