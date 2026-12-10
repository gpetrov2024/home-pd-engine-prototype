import { parseISO } from 'date-fns'
import type { Address, DeliveryWindow, IsoDate } from '@/contracts/domain'
import { addDaysIso } from '@/engine/clock'
import type { ConsoleLine, ConsoleOrder } from './api'
import { deliveryDates, STATUS_LABEL } from './pinpoint'

/** On-screen text for the Vantive console's incoming orders (owner: Davin). */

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

export const formatTrip = (o: ConsoleOrder) =>
  o.trip ? `${formatDay(o.trip.departOn)} to ${formatDay(o.trip.returnOn)}` : ''

/** Send a travel order this many days before its delivery date, so the Travel Club can ship it. */
export const SEND_BY_DAYS = 3

export const sendBy = (o: ConsoleOrder) => addDaysIso(o.order.deliveryWindow.date, -SEND_BY_DAYS)

/** "3 a night for 7 nights, plus 6 spare" */
export function whyThisMany(line: ConsoleLine, nights: number): string {
  if (line.perNight === 0) return 'Checked by the care team'
  const base = line.perNight * nights
  const spare = line.quantity - base
  const each = `${line.perNight} a night for ${formatNights(nights)}`
  return spare > 0 ? `${each}, plus ${spare} spare` : each
}

export type OrderStage = 'waiting' | 'approved' | 'sent'

export const stageOf = (o: ConsoleOrder): OrderStage =>
  o.sentOn ? 'sent' : o.approval || !o.needsApproval ? 'approved' : 'waiting'

export const STAGE_LABEL: Record<OrderStage, string> = {
  waiting: 'Waiting for nurse approval',
  approved: 'Approved, ready to send',
  sent: 'Sent',
}

/** "Travel order for Maria G." or "Reorder for Jamal R." */
export const orderTitle = (o: ConsoleOrder) =>
  `${o.kind === 'travel' ? 'Travel order' : 'Reorder'} for ${o.patientName}`

/** The status and the date beside each order in the queue. */
export function queueStatus(o: ConsoleOrder): { label: string; when: string } {
  const deliverOn = formatDay(o.order.deliveryWindow.date)
  if (!o.sentOn) {
    if (o.kind === 'travel') {
      return {
        label: stageOf(o) === 'waiting' ? 'Waiting for approval' : 'Approved',
        when: `Send by ${formatDay(sendBy(o))}`,
      }
    }
    return { label: STATUS_LABEL.placed, when: `Deliver ${deliverOn}` }
  }
  const label = STATUS_LABEL[o.delivery.status]
  switch (o.delivery.status) {
    case 'delivered':
      return { label, when: deliverOn }
    case 'out-for-delivery':
      return { label, when: 'Arrives today' }
    case 'shipped':
      return { label, when: `Arrives ${deliverOn}` }
    default:
      return { label, when: `Ships ${formatDay(o.delivery.shippedOn ?? o.sentOn)}` }
  }
}

const STATUS_ORDER = ['placed', 'confirmed', 'shipped', 'out-for-delivery', 'delivered'] as const

export interface TrackingStep {
  label: string
  when: string
  done: boolean
}

/** The steps under "Delivery tracking", from MyPD to the door. */
export function trackingSteps(o: ConsoleOrder): TrackingStep[] {
  const reached = (s: typeof o.delivery.status) =>
    o.sentOn !== null && STATUS_ORDER.indexOf(o.delivery.status) >= STATUS_ORDER.indexOf(s)
  const dates = o.sentOn ? deliveryDates(o.kind, o.delivery.outOn, o.sentOn) : null
  const window = o.order.deliveryWindow
  const first: TrackingStep[] =
    o.kind === 'travel'
      ? [
          { label: 'Sent from MyPD', when: formatDay(o.receivedOn), done: true },
          {
            label: 'Approved by nurse',
            when: o.approval ? formatDay(o.approval.on) : 'Waiting',
            done: o.approval !== null,
          },
        ]
      : [{ label: 'Placed in MyPD', when: formatDay(o.receivedOn), done: true }]
  return [
    ...first,
    {
      label: 'Confirmed',
      when: o.sentOn ? formatDay(o.sentOn) : 'After you send',
      done: reached('confirmed'),
    },
    {
      label: 'Shipped',
      when: dates ? formatDay(dates.shippedOn) : 'Before delivery',
      done: reached('shipped'),
    },
    { label: 'Out for delivery', when: formatDay(window.date), done: reached('out-for-delivery') },
    {
      label: 'Delivered',
      when: `${formatDay(window.date)}, ${window.slot}`,
      done: reached('delivered'),
    },
  ]
}

export const KIND_FILTERS = [
  { value: undefined, label: 'All' },
  { value: 'travel', label: 'Travel' },
  { value: 'reorder', label: 'Reorders' },
] as const

/** Where a sent order goes. */
const SYSTEM: Record<ConsoleOrder['kind'], string> = {
  travel: 'the Global Travel Club (simulated)',
  reorder: 'JD Edwards (simulated)',
}

export const content = {
  title: 'Incoming orders',
  intro: 'Check each order, then send it. Nothing is sent on its own.',
  queueLabel: 'Incoming orders',
  filterLabel: 'Show orders',
  toCheck: 'To check',
  toCheckEmpty:
    'Nothing to check right now. New orders show up here when a patient sends one from MyPD (simulated).',
  sent: 'On the way',
  delivered: 'Delivered',
  emptyTitle: 'No orders yet',
  emptyBody:
    'When a patient confirms a reorder or plans a trip in MyPD (simulated), the order shows up here, filled in from their prescription.',
  emptyKind: (kind: string) => `No ${kind} right now. Choose All to see every order.`,
  errorTitle: 'We couldn’t load orders',
  errorBody: 'Nothing was sent. Try again in a moment.',
  pickOrder: 'Pick an order on the left to check it.',
  back: 'Back to all orders',
  itemsTitle: 'Items',
  itemsIntro: (name: string) =>
    `Suggested quantities, based on ${name}’s prescription. Check before sending.`,
  sendButton: 'Send order',
  sending: 'Sending…',
  sendHelp: (kind: ConsoleOrder['kind']) =>
    `Nothing goes to ${SYSTEM[kind]} until you choose Send order.`,
  waitingHelp:
    'You can send the order once the PD nurse approves the trip in the clinic. Until then, nothing is sent.',
  sendFailed: 'The order wasn’t sent, so nothing changed and it’s still here to send. Try again.',
  sentTitle: (kind: ConsoleOrder['kind']) => `Order sent to ${SYSTEM[kind]}`,
  trackingTitle: 'Delivery tracking',
  trackingSource: 'From Pinpoint Delivery (simulated)',
  covers: 'Covers',
  quantityError: 'Enter a whole number from 0 to 500',
  allZeroError: 'At least one item needs a quantity above 0',
} as const
