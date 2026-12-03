import type { Id, IsoDate, Order } from '@/contracts/domain'
import { addDaysIso, DEMO_START_DATE } from '@/engine/clock'
import { DELIVERY_DAYS, homeAddresses, patients, SUPPLY_ITEMS, supplyForecast } from '@/mocks/seed'

/**
 * REORDERS ALREADY ON THEIR WAY (simulated, owner: Davin)
 *
 * The seed books a home delivery for several patients (for example Ben W. on
 * day 7, Maria G. on day 10). Each of those is a monthly reorder the specialist
 * sent before the demo started, so the console opens with real work in it and
 * agrees with what MyPD shows. Their status moves with the demo clock.
 */

/** A booked reorder is placed this many days before its delivery (so all are placed before day 0), and sent the day after. */
const PLACED_DAYS_BEFORE = 16

export interface BookedReorder {
  order: Order
  sentOn: IsoDate
}

/** A month of each item, sized from the prescription, as MyPD suggests it. */
export function monthlyLines(patientId: Id): Order['lines'] {
  const bags = patients.find((p) => p.id === patientId)?.prescription.bagsPerNight ?? 3
  return [
    { ...SUPPLY_ITEMS.bags, quantity: DELIVERY_DAYS * bags },
    { ...SUPPLY_ITEMS.cassettes, quantity: DELIVERY_DAYS },
    { ...SUPPLY_ITEMS.drainBags, quantity: DELIVERY_DAYS },
  ]
}

function build(): BookedReorder[] {
  return patients.flatMap((patient) => {
    const deliverOn = supplyForecast(patient.id, DEMO_START_DATE)?.nextDeliveryOn
    const deliverTo = homeAddresses[patient.id]
    if (!deliverOn || !deliverTo) return []
    const placedOn = addDaysIso(deliverOn, -PLACED_DAYS_BEFORE)
    const order: Order = {
      id: `order-booked-${patient.id}`,
      patientId: patient.id,
      kind: 'reorder',
      lines: monthlyLines(patient.id),
      placedOn,
      deliveryWindow: { date: deliverOn, slot: 'morning' },
      deliverTo,
      status: 'confirmed',
    }
    return [{ order, sentOn: addDaysIso(placedOn, 1) }]
  })
}

export const bookedReorders: BookedReorder[] = build()

/**
 * The booked reorders still in play. A reorder placed in MyPD during the demo
 * becomes that patient's next delivery (as MyPD shows it), so it replaces theirs.
 */
export function activeBooked(reorderedPatients: Id[]): BookedReorder[] {
  return bookedReorders.filter((b) => !reorderedPatients.includes(b.order.patientId))
}

export function findBooked(orderId: Id): BookedReorder | undefined {
  return bookedReorders.find((b) => b.order.id === orderId)
}
