import type { IsoDate, Order, OrderStatus } from '@/contracts/domain'
import { addDaysIso } from '@/engine/clock'

/**
 * PINPOINT DELIVERY (simulated, owner: Davin)
 *
 * Where an order is on its way, worked out from the demo clock. Nothing moves
 * until the specialist sends the order:
 *
 *   not sent yet                 placed
 *   sent                         confirmed (same day)
 *   a few days before delivery   shipped (1 day for reorders, 2 for travel)
 *   on the delivery day          out-for-delivery
 *   the morning after            delivered
 */

/** Days before the delivery date that the box leaves the warehouse. */
export const SHIP_LEAD_DAYS: Record<Order['kind'], number> = { reorder: 1, travel: 2 }

export interface DeliveryDates {
  shippedOn: IsoDate
  outOn: IsoDate
}

export function deliveryDates(
  kind: Order['kind'],
  deliverOn: IsoDate,
  sentOn: IsoDate,
): DeliveryDates {
  const planned = addDaysIso(deliverOn, -SHIP_LEAD_DAYS[kind])
  // Sent late: it ships the day it's sent.
  return { shippedOn: planned < sentOn ? sentOn : planned, outOn: deliverOn }
}

export function deliveryStatus(
  kind: Order['kind'],
  deliverOn: IsoDate,
  sentOn: IsoDate | undefined,
  today: IsoDate,
): OrderStatus {
  if (!sentOn || today < sentOn) return 'placed'
  if (today > deliverOn) return 'delivered'
  if (today === deliverOn) return 'out-for-delivery'
  return today >= deliveryDates(kind, deliverOn, sentOn).shippedOn ? 'shipped' : 'confirmed'
}

export const STATUS_LABEL: Record<OrderStatus, string> = {
  placed: 'Placed',
  confirmed: 'Confirmed',
  shipped: 'Shipped',
  'out-for-delivery': 'Out for delivery',
  delivered: 'Delivered',
}
