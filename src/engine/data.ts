import type { Id, IsoDate, Patient, SupplyForecast, Treatment } from '@/contracts/domain'

/**
 * ENGINE DATA SOURCE (owner: engine / Davin)
 *
 * Where the nightly run reads patients, nights and supplies from. The mock data
 * services (#28) plug in the seed data with setEngineData(); tests plug in
 * their own fixtures. Until then the engine has no patients and does nothing.
 */
export interface EngineData {
  /** Every patient on the program, active or not. */
  patients: () => Patient[]
  /** All of one patient's nights, including ones dated after today (they surface as the clock moves). */
  treatments: (patientId: Id) => Treatment[]
  /** Supply estimate for a patient on a date, if the patient has one. */
  supply?: (patientId: Id, asOf: IsoDate) => SupplyForecast | undefined
  /** The clinic manager (StaffMember id) who gets day-5 escalations. */
  clinicManagerId: Id
}

const empty: EngineData = { patients: () => [], treatments: () => [], clinicManagerId: '' }

let source: EngineData = empty

export function setEngineData(data: EngineData): void {
  source = data
}

export function getEngineData(): EngineData {
  return source
}
