import type { Address, Id, IsoDate } from '@/contracts/domain'
import { faker } from './faker'
import { patients } from './people'

/**
 * HOMES AND TRIPS (owner: Dylan). Made-up addresses from the fixed-seed Faker.
 */

function address(): Address {
  return {
    line1: faker.location.streetAddress(),
    city: faker.location.city(),
    state: faker.location.state({ abbreviated: true }),
    postalCode: faker.location.zipCode('#####'),
  }
}

/** Where reorders are delivered, by patient id. */
export const homeAddresses: Record<Id, Address> = Object.fromEntries(
  patients.map((p) => [p.id, address()]),
)

/**
 * Maria G.'s summer trip, before it is a Trip. No trip exists when the demo
 * starts: she creates it in Trip Planner (Phase 2), which then makes the Trip
 * and its travel order.
 */
export interface TripIdea {
  patientId: Id
  label: string
  destination: Address
  departOn: IsoDate
  returnOn: IsoDate
}

export const mariaTripIdea: TripIdea = {
  patientId: 'p-maria',
  label: 'Visiting my sister',
  destination: address(),
  departOn: '2026-07-10',
  returnOn: '2026-07-17',
}
