import type { Id, IsoDate, SupplyForecast, SupplyItem, SupplyLevel } from '@/contracts/domain'
import { dateToDay, dayToDate } from './dates'
import { patientId, patients, type PersonaKey } from './people'

/**
 * SUPPLIES ON HAND (owner: Dylan) — stands in for the simulated JD Edwards
 * estimate from cycler use.
 *
 * Each persona starts day 1 with a set number of days left. A day of supplies
 * goes each night, and a scheduled delivery adds DELIVERY_DAYS more. Only Ana P.
 * and Jamal R. have a suggested reorder that hasn't been placed.
 */

export const DELIVERY_DAYS = 30

export const SUPPLY_ITEMS = {
  bags: { sku: 'SIM-SOL-5L', name: 'Solution bags, 5 L', unit: 'bag' },
  cassettes: { sku: 'SIM-CAS-01', name: 'Cycler cassettes', unit: 'cassette' },
  drainBags: { sku: 'SIM-DRN-01', name: 'Drain bags', unit: 'bag' },
} as const satisfies Record<string, SupplyItem>

/** Cassettes and drain bags run a few days ahead of solution bags. */
const EXTRA_DAYS_SMALL_ITEMS = 5

interface SupplySetup {
  /** Days of solution bags left on day 1. */
  daysLeftOnDay1: number
  /** Demo day of the next delivery, if one is booked. */
  deliveryDay?: number
  /** Demo day a reorder was suggested and not placed. */
  reorderSuggestedOn?: number
}

const setups: Record<PersonaKey, SupplySetup> = {
  maria: { daysLeftOnDay1: 18, deliveryDay: 10 },
  robert: { daysLeftOnDay1: 20, deliveryDay: 12 },
  // Suggested on day -3, when 10 days were left. Not placed: 4 days late on day 1.
  ana: { daysLeftOnDay1: 6, reorderSuggestedOn: -3 },
  tom: { daysLeftOnDay1: 22, deliveryDay: 14 },
  omar: { daysLeftOnDay1: 16, deliveryDay: 8 },
  dev: { daysLeftOnDay1: 25, deliveryDay: 15 },
  lena: { daysLeftOnDay1: 21, deliveryDay: 9 },
  // About 4 days left on day 1. Suggested on day -9, when 14 were left.
  jamal: { daysLeftOnDay1: 4, reorderSuggestedOn: -9 },
  ben: { daysLeftOnDay1: 19, deliveryDay: 7 },
}

const setupById = new Map(
  (Object.keys(setups) as PersonaKey[]).map((key) => [patientId(key), setups[key]]),
)

function level(item: SupplyItem, daysLeft: number, usedPerNight: number): SupplyLevel {
  return { ...item, onHand: daysLeft * usedPerNight, usedPerNight, daysLeft }
}

/** The supply estimate for one persona on a date. */
export function supplyForecast(id: Id, asOf: IsoDate): SupplyForecast | undefined {
  const patient = patients.find((p) => p.id === id)
  const setup = setupById.get(id)
  if (!patient || !setup) return undefined

  const day = dateToDay(asOf)
  const delivered = setup.deliveryDay !== undefined && day >= setup.deliveryDay
  const daysLeft = Math.max(0, setup.daysLeftOnDay1 - (day - 1) + (delivered ? DELIVERY_DAYS : 0))
  const nextDeliveryDay =
    setup.deliveryDay === undefined
      ? undefined
      : delivered
        ? setup.deliveryDay + DELIVERY_DAYS
        : setup.deliveryDay
  const reorderSuggested = setup.reorderSuggestedOn !== undefined && day >= setup.reorderSuggestedOn

  return {
    patientId: id,
    asOf,
    items: [
      level(SUPPLY_ITEMS.bags, daysLeft, patient.prescription.bagsPerNight),
      level(SUPPLY_ITEMS.cassettes, daysLeft + EXTRA_DAYS_SMALL_ITEMS, 1),
      level(SUPPLY_ITEMS.drainBags, daysLeft + EXTRA_DAYS_SMALL_ITEMS, 1),
    ],
    daysLeft,
    reorderSuggested,
    ...(nextDeliveryDay !== undefined ? { nextDeliveryOn: dayToDate(nextDeliveryDay) } : {}),
  }
}
