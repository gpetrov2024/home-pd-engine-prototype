import { formatDate, tr, type Language } from '@/app/language'
import type { CareMessage, ContactPreference } from '@/contracts/domain'
import { MESSAGE_MAX } from '@/contracts/schemas'

/**
 * Words on the MyPD messages screen (owner: Dylan). Plain language, about a 6th
 * to 8th grade reading level. Never promises how fast someone replies. Each
 * function takes the reader's language and defaults to English.
 */

export { MESSAGE_MAX }

/** Short starts for the most common reasons someone can't talk on the phone. They fill the box, they don't send. */
export const quickStarts = (lang: Language = 'en'): readonly string[] => [
  tr(lang, 'I can’t talk on the phone right now.', 'Ahora no puedo hablar por teléfono.'),
  tr(lang, 'Please text me instead of calling.', 'Por favor, envíeme un texto en vez de llamar.'),
  tr(lang, 'Please call me back later today.', 'Por favor, llámeme más tarde hoy.'),
]

export interface PreferenceOption {
  value: ContactPreference
  label: string
  hint: string
}

export const preferenceOptions = (lang: Language = 'en'): readonly PreferenceOption[] => [
  {
    value: 'call',
    label: tr(lang, 'Phone call', 'Llamada'),
    hint: tr(
      lang,
      'Your nurse calls the number your clinic has for you.',
      'Su equipo de enfermería llama al número que su clínica tiene de usted.',
    ),
  },
  {
    value: 'text',
    label: tr(lang, 'Text message', 'Mensaje de texto'),
    hint: tr(
      lang,
      'We text you when there’s a new message here. To keep it private, the text doesn’t include the message.',
      'Le enviamos un texto cuando hay un mensaje nuevo aquí. Para cuidar su privacidad, el texto no incluye el mensaje.',
    ),
  },
  {
    value: 'mypd',
    label: tr(lang, 'Message in MyPD only', 'Solo mensajes en MyPD'),
    hint: tr(
      lang,
      'You’ll see new messages when you open MyPD.',
      'Verá los mensajes nuevos cuando abra MyPD.',
    ),
  },
]

export function preferenceLabel(preference: ContactPreference, lang: Language = 'en'): string {
  const options = preferenceOptions(lang)
  return (options.find((o) => o.value === preference) ?? options[0])?.label ?? ''
}

export type MessageError = 'empty' | 'too-long'

export function checkMessage(body: string): MessageError | null {
  const text = body.trim()
  if (text.length === 0) return 'empty'
  if (text.length > MESSAGE_MAX) return 'too-long'
  return null
}

export function messageError(error: MessageError, lang: Language = 'en'): string {
  return error === 'empty'
    ? tr(lang, 'Write a message first.', 'Primero escriba un mensaje.')
    : tr(
        lang,
        `Keep your message under ${MESSAGE_MAX} characters.`,
        `Su mensaje debe tener menos de ${MESSAGE_MAX} caracteres.`,
      )
}

export const sendFailed = (lang: Language = 'en') =>
  tr(
    lang,
    'We couldn’t send your message. It’s still in the box, so you can try again.',
    'No pudimos enviar su mensaje. Sigue en el cuadro, así que puede intentarlo de nuevo.',
  )

/** "You", or the care partner's or nurse's name, for the line above each message. */
export function authorLabel(
  message: CareMessage,
  viewerIs: 'patient' | 'care-partner',
  lang: Language = 'en',
): string {
  if (message.from === viewerIs) return tr(lang, 'You', 'Usted')
  if (message.from === 'nurse') {
    return tr(
      lang,
      `${message.authorName}, your care team`,
      `${message.authorName}, su equipo de atención`,
    )
  }
  return message.authorName
}

/** "Today", "Yesterday" or "Tue, Mar 3". */
export function dayLabel(date: string, today: string, lang: Language = 'en'): string {
  if (date === today) return tr(lang, 'Today', 'Hoy')
  const diff = Math.round((Date.parse(today) - Date.parse(date)) / 86_400_000)
  if (diff === 1) return tr(lang, 'Yesterday', 'Ayer')
  return formatDate(lang, date, { weekday: 'short', month: 'short', day: 'numeric' })
}
