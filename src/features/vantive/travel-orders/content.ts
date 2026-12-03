import { parseISO } from 'date-fns'
import type { Address, DeliveryWindow, IsoDate } from '@/contracts/domain'
import { addDaysIso } from '@/engine/clock'
import type { TravelLine, TravelOrder } from './api'

/** On-screen text for the Vantive travel orders console (owner: Davin). */

const dayFormat = new Intl.DateTimeFormat('en-US', {
  weekday: 'short',
  month: 'short',
  day: 'numeric',
})

/** "Tue, Mar 3" */
export const formatDay = (date: IsoDate) => dayFormat.format(parseISO(date))

const SLOT: Record<DeliveryWindow['slot'], string> = {
  morning: 'morning (8 AM to 12 PM)',
  afternoon: 'afternoon (12 PM to 5 PM)',
  evening: 'evening (5 PM to 8 PM)',
}

export const formatWindow = (w: DeliveryWindow) => `${formatDay(w.date)}, ${SLOT[w.slot]}`

export const formatAddress = (a: Address) =>
  [a.line1, a.line2, `${a.city}, ${a.state} ${a.postalCode}`].filter(Boolean).join(', ')

const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`

export const formatNights = (n: number) => plural(n, 'night')

export const formatTrip = (o: TravelOrder) =>
  `${formatDay(o.trip.departOn)} to ${formatDay(o.trip.returnOn)}`

/** Days the Travel Club needs to ship before the delivery date. */
export const SHIP_LEAD_DAYS = 3

export const sendBy = (o: TravelOrder) => addDaysIso(o.order.deliveryWindow.date, -SHIP_LEAD_DAYS)

/** "3 a night for 7 nights, plus 6 spare" */
export function whyThisMany(line: TravelLine, nights: number): string {
  if (line.perNight === 0) return 'Checked by the care team'
  const base = line.perNight * nights
  const spare = line.quantity - base
  const each = `${line.perNight} a night for ${formatNights(nights)}`
  return spare > 0 ? `${each}, plus ${spare} spare` : each
}

export type OrderStage = 'waiting' | 'approved' | 'sent'

export const stageOf = (o: TravelOrder): OrderStage =>
  o.sentOn ? 'sent' : o.approval ? 'approved' : 'waiting'

export const STAGE_LABEL: Record<OrderStage, string> = {
  waiting: 'Waiting for nurse approval',
  approved: 'Approved, ready to send',
  sent: 'Sent',
}

export const content = {
  title: 'Travel orders',
  intro: 'Check each order, then send it. Nothing is sent on its own.',
  queueLabel: 'Incoming travel orders',
  toCheck: 'To check',
  sent: 'Sent',
  emptyTitle: 'No travel orders yet',
  emptyBody:
    'When a patient plans a trip in MyPD (simulated), the order shows up here, filled in from their prescription.',
  errorTitle: 'We couldn’t load travel orders',
  errorBody: 'Nothing was sent. Try again in a moment.',
  pickOrder: 'Pick an order on the left to check it.',
  back: 'Back to all orders',
  itemsTitle: 'Items',
  itemsIntro: (name: string) =>
    `Suggested quantities, based on ${name}’s prescription. Check before sending.`,
  sendButton: 'Send order',
  sending: 'Sending…',
  sendHelp: 'Nothing goes to the Global Travel Club (simulated) until you choose Send order.',
  waitingHelp:
    'You can send the order once the PD nurse approves the trip in the clinic. Until then, nothing is sent.',
  sendFailed: 'The order wasn’t sent. Check your connection and try again.',
  sentTitle: 'Order sent to the Global Travel Club (simulated)',
  quantityError: 'Enter a whole number from 0 to 500',
  allZeroError: 'At least one item needs a quantity above 0',
} as const
