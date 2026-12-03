import type { Address, DeliveryWindow, OrderLine, SupplyLevel } from '@/contracts/domain'

/** MyPD supplies text (owner: Dylan). Plain language, units in words. */

const NBSP = ' '
const at = (date: string) => new Date(`${date}T12:00:00Z`)
const dayLong = new Intl.DateTimeFormat('en-US', {
  weekday: 'long',
  month: 'long',
  day: 'numeric',
  timeZone: 'UTC',
})
const dayShort = new Intl.DateTimeFormat('en-US', {
  weekday: 'short',
  month: 'short',
  day: 'numeric',
  timeZone: 'UTC',
})

/** "Solution bags, 5 L" becomes "solution bags (5 L)", with the unit kept on one line. */
export function itemName(name: string): string {
  const [main = name, size] = name.split(', ')
  const lower = main.charAt(0).toLowerCase() + main.slice(1)
  return size ? `${lower} (${size.replace(' ', NBSP)})` : lower
}

/** "90 solution bags (5 L)" */
export const orderLine = (line: OrderLine) => `${line.quantity}${NBSP}${itemName(line.name)}`

/** "About 57 left. You use 3 a night." */
export function levelLine(level: SupplyLevel): string {
  return `About ${level.onHand} left. You use ${level.usedPerNight} a night.`
}

const slotWords = {
  morning: 'in the morning',
  afternoon: 'in the afternoon',
  evening: 'in the evening',
}

/** "Thursday, March 5, in the morning" */
export const windowLong = (w: DeliveryWindow) =>
  `${dayLong.format(at(w.date))}, ${slotWords[w.slot]}`

/** Two lines for a delivery time option: "Thu, Mar 5" and "Morning". */
export function windowOption(w: DeliveryWindow): { day: string; slot: string } {
  return {
    day: dayShort.format(at(w.date)),
    slot: w.slot.charAt(0).toUpperCase() + w.slot.slice(1),
  }
}

export const windowKey = (w: DeliveryWindow) => `${w.date}-${w.slot}`

export const addressLine = (a: Address) =>
  [a.line1, a.line2, `${a.city}, ${a.state} ${a.postalCode}`].filter(Boolean).join(', ')
