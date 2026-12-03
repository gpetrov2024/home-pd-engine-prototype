import type { Id, IsoDate, Patient, SupplyForecast, Treatment } from '@/contracts/domain'
import { CLINIC_MANAGER_ID, patients } from './people'
import { supplyForecast } from './supplies'
import { treatmentsByPatient } from './treatments'

/**
 * SEEDED DEMO DATA (owner: Dylan). The same on every load: hand-written story
 * nights plus a fixed-seed Faker. Built from docs/personas.md.
 */
export { SEED_START_DATE, dayToDate } from './dates'
export {
  CLINIC_MANAGER_ID,
  CLINIC_NAME,
  NURSE_ID,
  consents,
  patientId,
  patients,
  previousPrescriptions,
  staff,
  type PersonaKey,
} from './people'
export { homeAddresses, mariaTripIdea, type TripIdea } from './places'
export { DELIVERY_DAYS, SUPPLY_ITEMS, supplyForecast } from './supplies'
export { LAST_SEED_DAY, treatmentsByPatient } from './treatments'

/**
 * Ready for the engine's setEngineData() (same shape as its EngineData).
 * Plugging it in belongs to the mock data services (#28).
 */
export const seedEngineData: {
  patients: () => Patient[]
  treatments: (patientId: Id) => Treatment[]
  supply: (patientId: Id, asOf: IsoDate) => SupplyForecast | undefined
  clinicManagerId: Id
} = {
  patients: () => patients,
  treatments: (id) => treatmentsByPatient[id] ?? [],
  supply: supplyForecast,
  clinicManagerId: CLINIC_MANAGER_ID,
}
