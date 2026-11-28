/**
 * DOMAIN CONTRACTS (assigned to Grace, platform, and Davin, engine)
 *
 * These are the shared data shapes every module builds against. They are
 * intentionally EMPTY STUBS: filling them in is the team's first pull request
 * ("contracts PR"), using the PRD's conceptual model (docs/PRD.md) and Davin's
 * architecture (docs/architecture.md).
 *
 * Rules:
 * - Merge the contracts PR before anyone builds screens that depend on it.
 * - After that, any change here needs platform review (CODEOWNERS enforces it).
 * - Add a Zod schema next to each type when you fill it in (src/contracts/schemas.ts),
 *   so broken mock data fails loudly instead of silently breaking a screen.
 */

export type Id = string

// ---- Patients and treatments (source: simulated Sharesource) ----
export interface Patient {
  id: Id
  // TODO(contracts PR)
}

export interface Treatment {
  id: Id
  patientId: Id
  // TODO(contracts PR)
}

// ---- Engine (source: simulated Fabric / Azure ML) ----
export interface RiskScore {
  patientId: Id
  // TODO(contracts PR)
}

export interface Flag {
  id: Id
  patientId: Id
  // TODO(contracts PR)
}

// ---- Nurse workflow ----
export interface Task {
  id: Id
  flagId: Id
  // TODO(contracts PR)
}

export interface Outcome {
  id: Id
  taskId: Id
  // TODO(contracts PR)
}

export interface ExitReason {
  patientId: Id
  // TODO(contracts PR)
}

export interface Consent {
  patientId: Id
  // TODO(contracts PR)
}

// ---- Supplies and travel (source: simulated JD Edwards, Pinpoint, Travel Club) ----
export interface SupplyForecast {
  patientId: Id
  // TODO(contracts PR)
}

export interface Order {
  id: Id
  patientId: Id
  // TODO(contracts PR)
}

export interface Trip {
  id: Id
  patientId: Id
  // TODO(contracts PR)
}

// ---- Transitional care (source: simulated Dynamics 365 Field Service) ----
export interface Visit {
  id: Id
  patientId: Id
  // TODO(contracts PR)
}
