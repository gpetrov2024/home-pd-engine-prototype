import { capitalize, formatDate, tr, type Language } from '@/app/language'
import type { Address, DeliveryWindow, OrderLine, SupplyLevel } from '@/contracts/domain'

/**
 * MyPD supplies text (owner: Dylan). Plain language, units in words. Each function
 * takes the reader's language last and defaults to English.
 */

const NBSP = '\u00a0'

/** The catalogue's item names in Spanish. Anything new is shown as the catalogue has it. */
const ITEM_ES: Record<string, string> = {
  'Solution bags': 'bolsas de solución',
  'Cycler cassettes': 'casetes de cicladora',
  'Drain bags': 'bolsas de drenaje',
}

/** "Solution bags, 5 L" becomes "solution bags (5 L)", with the unit kept on one line. */
export function itemName(name: string, lang: Language = 'en'): string {
  const [main = name, size] = name.split(', ')
  const lower =
    lang === 'es' ? (ITEM_ES[main] ?? main) : main.charAt(0).toLowerCase() + main.slice(1)
  return size ? `${lower} (${size.replace(' ', NBSP)})` : lower
}

/** "90 solution bags (5 L)" */
export const orderLine = (line: OrderLine, lang: Language = 'en') =>
  `${line.quantity}${NBSP}${itemName(line.name, lang)}`

/** "About 57 left. You use 3 a night." */
export function levelLine(level: SupplyLevel, lang: Language = 'en'): string {
  return tr(
    lang,
    `About ${level.onHand} left. You use ${level.usedPerNight} a night.`,
    `Quedan unos ${level.onHand}. Usa ${level.usedPerNight} cada noche.`,
  )
}

const SLOT: Record<DeliveryWindow['slot'], { en: string; es: string }> = {
  morning: { en: 'morning', es: 'mañana' },
  afternoon: { en: 'afternoon', es: 'tarde' },
  evening: { en: 'evening', es: 'noche' },
}

const LONG: Intl.DateTimeFormatOptions = { weekday: 'long', month: 'long', day: 'numeric' }
const SHORT: Intl.DateTimeFormatOptions = { weekday: 'short', month: 'short', day: 'numeric' }

/** "Thursday, March 5, in the morning" */
export const windowLong = (w: DeliveryWindow, lang: Language = 'en') =>
  `${formatDate(lang, w.date, LONG)}, ${tr(lang, 'in the', 'por la')} ${SLOT[w.slot][lang]}`

/** Two lines for a delivery time option: "Thu, Mar 5" and "Morning". */
export function windowOption(
  w: DeliveryWindow,
  lang: Language = 'en',
): { day: string; slot: string } {
  return { day: formatDate(lang, w.date, SHORT), slot: capitalize(SLOT[w.slot][lang]) }
}

export const windowKey = (w: DeliveryWindow) => `${w.date}-${w.slot}`

export const addressLine = (a: Address) =>
  [a.line1, a.line2, `${a.city}, ${a.state} ${a.postalCode}`].filter(Boolean).join(', ')
