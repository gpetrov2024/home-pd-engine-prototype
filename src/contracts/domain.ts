/**
 * DOMAIN CONTRACTS (assigned to Grace, platform, and Davin, engine)
 *
 * The shared data shapes every module builds against, agreed in the
 * contracts request (#59) from the PRD's conceptual model (docs/PRD.md) and
 * Davin's architecture (docs/architecture.md).
 *
 * Rules:
 * - Any change here needs platform review (CODEOWNERS enforces it). Open a
 *   "Shared change request" issue first.
 * - Every type has a Zod schema in src/contracts/schemas.ts. Change both
 *   together: the schemas are checked against these types, so a mismatch fails
 *   the type check.
 * - Every date comes from the simulation clock, never the real clock.
 */

export type Id = string
/** Calendar date, "2026-03-03". Every date comes from the simulation clock, never the real clock. */
export type IsoDate = string
/** Date and time, "2026-03-03T07:30:00Z". Only for things that need a time of day. */
export type IsoDateTime = string

// ---- Simulation clock (engine) ----
export interface SimClock {
  /** Simulation day, 0 at the start of the demo. Goes up by 1 per "move forward one night". */
  day: number
  date: IsoDate
}

// ---- People ----
export interface StaffMember {
  id: Id
  /** As in docs/personas.md, e.g. "J. Alvarez". */
  name: string
  role: 'pd-nurse' | 'clinic-manager' | 'transitional-care' | 'vantive-supply-travel'
}

export interface CarePartner {
  name: string
  /** e.g. "Daughter". */
  relationship: string
}

// ---- Patients and treatments (simulated Sharesource) ----
export interface Prescription {
  id: Id
  patientId: Id
  effectiveFrom: IsoDate
  /** Planned treatment length per night. */
  plannedMinutes: number
  cyclesPerNight: number
  fillVolumeMl: number
  /** Fluid removal the nurse expects per night (ultrafiltration). */
  targetUfMl: number
  /** Solution bags used per night. Sizes reorders and trip orders. */
  bagsPerNight: number
}

export interface Patient {
  id: Id
  /** As in docs/personas.md, e.g. "Maria G.". */
  name: string
  /** e.g. "55–64". No dates of birth. */
  ageRange: string
  /** "Riverside Home Program" only. */
  clinicName: string
  /** The assigned PD nurse (StaffMember id). */
  nurseId: Id
  /** First day of home PD. Days on PD and "new patient" (day 0 to 90) are counted from this. */
  pdStartDate: IsoDate
  therapy: 'APD'
  carePartner?: CarePartner
  prescription: Prescription
  /** "exited" once a coded exit reason is recorded. */
  status: 'active' | 'exited'
}

export type TreatmentStatus = 'complete' | 'short' | 'skipped'

/** One night on the cycler. */
export interface Treatment {
  id: Id
  patientId: Id
  date: IsoDate
  status: TreatmentStatus
  prescriptionId: Id
  plannedMinutes: number
  /** 0 when skipped. */
  actualMinutes: number
  /** Fluid removed this night. 0 when skipped. */
  ufMl: number
  drainAlarms: number
  otherAlarms: number
}

// ---- Engine (simulated Fabric / Azure ML) ----
/** Matches the risk-high / risk-medium / risk-ok theme tokens. On screen: "High risk", "Medium risk", "On track". */
export type RiskLevel = 'high' | 'medium' | 'ok'

export type RiskReasonCode =
  | 'short-treatments'
  | 'skipped-treatments'
  | 'uf-down'
  | 'drain-alarms'
  | 'alarms-up'
  | 'low-supplies'
  | 'late-reorder'

export interface RiskReason {
  code: RiskReasonCode
  /** In the nurse's terms, e.g. "3 short treatments in 7 days". */
  label: string
  /** Optional numbers for the patient view, e.g. "Fluid removal down 20% over 2 weeks". */
  detail?: string
}

/** The nightly score. No forecasts: it describes what already happened. */
export interface RiskScore {
  patientId: Id
  date: IsoDate
  /** 0 to 100, higher is more at risk. */
  score: number
  level: RiskLevel
  /** Top 3 at most, most important first. */
  reasons: RiskReason[]
  /** True in the first 90 days, when tighter thresholds apply. */
  newPatientThresholds: boolean
  /**
   * True when the tighter first-90-day thresholds raised this to medium or high
   * and the usual thresholds would have left it "ok". Always false after day 90.
   */
  flaggedOnlyByNewPatientThresholds: boolean
  /** Start of the window the patient's own baseline is taken from. Moves on a prescription change. */
  baselineFrom: IsoDate
}

export interface Flag {
  id: Id
  patientId: Id
  raisedOn: IsoDate
  level: RiskLevel
  /** Copy of the reasons when the flag was raised, so they don't change under the nurse. */
  reasons: RiskReason[]
  nurseId: Id
  taskId: Id
}

// ---- Nurse workflow (simulated Dynamics 365 / Power Apps) ----
export type NextStepKind = 'call' | 'retraining' | 'prescription-review' | 'referral'

export interface SuggestedNextStep {
  kind: NextStepKind
  /** The action only, e.g. "Call to check on the treatment routine". The screen supplies the "Suggested next step" label. */
  text: string
}

export type TaskStatus = 'open' | 'escalated' | 'closed'

export interface Task {
  id: Id
  flagId: Id
  patientId: Id
  assignedTo: Id
  createdOn: IsoDate
  /** createdOn + 5 days. The 5-day clock counts down to this. */
  dueOn: IsoDate
  suggestedNextStep: SuggestedNextStep
  status: TaskStatus
  /** Set when the task is still open at day 5. */
  escalatedOn?: IsoDate
  /** The clinic manager (StaffMember id). */
  escalatedTo?: Id
  closedOn?: IsoDate
  outcomeId?: Id
}

export type OutcomeAction =
  | 'called'
  | 'left-message'
  /** Reached the patient by MyPD message or text, for patients who can't take a call. */
  | 'texted'
  | 'retraining-booked'
  | 'prescription-review'
  | 'referred'
  | 'not-at-risk'

export type OutcomeResult = 'back-on-track' | 'follow-up-needed' | 'no-change'

/** What the nurse did and what happened. Written back to Fabric as a label for the model. */
export interface Outcome {
  id: Id
  taskId: Id
  patientId: Id
  loggedOn: IsoDate
  loggedBy: Id
  action: OutcomeAction
  /** Who the nurse reached, if anyone. */
  reached: 'patient' | 'care-partner' | 'no-one'
  /** What happened. Use "no-change" for a "not-at-risk" dismissal. */
  result: OutcomeResult
  /** Whether the nurse followed the suggested next step (the playbook). */
  followedSuggestion: boolean
  /** Set when followedSuggestion is false. */
  whyNotFollowed?: string
  /** Required when action is "not-at-risk". */
  notAtRiskReason?: string
  note?: string
}

export type ExitReasonCode = 'in-center-hd' | 'transplant' | 'death' | 'other'

/** Coded when a patient leaves home PD. Stops scoring and labels the model. */
export interface ExitReason {
  patientId: Id
  date: IsoDate
  reason: ExitReasonCode
  recordedBy: Id
  note?: string
}

/** The patient's sharing choices (simulated Purview record). */
export interface Consent {
  patientId: Id
  /** False stops data flowing to the engine. The patient drops off the risk list. */
  shareWithEngine: boolean
  /** Lets the care partner see the patient's MyPD screens. */
  shareWithCarePartner: boolean
  updatedOn: IsoDate
}

// ---- Care messages (simulated Azure Communication Services, Teams and Dynamics 365) ----

/**
 * How the patient wants the care team to reach them. "text" sends a text that
 * only says a message is waiting in MyPD, never the message itself, because a
 * text isn't private.
 */
export type ContactPreference = 'call' | 'text' | 'mypd'

export type MessageSender = 'patient' | 'care-partner' | 'nurse'

/**
 * One message between a patient (or their care partner) and the care team.
 * Written only by a person: the product never writes a reply. Messages never
 * feed the risk model.
 */
export interface CareMessage {
  id: Id
  patientId: Id
  from: MessageSender
  /** e.g. "Maria G." or "J. Alvarez". */
  authorName: string
  body: string
  sentOn: IsoDate
  /** Order within the day, since the demo clock has no time of day. Higher is newer. */
  seq: number
  /** For messages to the care team: the nurse has opened them. Always true for the nurse's own. */
  readByNurse: boolean
}

export interface MessageThread {
  patientId: Id
  patientName: string
  nurseName: string
  preference: ContactPreference
  messages: CareMessage[]
}

// ---- Supplies and travel (simulated JD Edwards, Pinpoint, Global Travel Club) ----
export interface SupplyItem {
  sku: string
  /** Plain name, e.g. "Solution bags, 5 L". */
  name: string
  unit: string
}

export interface SupplyLevel extends SupplyItem {
  /** Estimated from cycler use, so the patient doesn't count boxes. */
  onHand: number
  usedPerNight: number
  daysLeft: number
}

export interface SupplyForecast {
  patientId: Id
  asOf: IsoDate
  items: SupplyLevel[]
  /** The lowest daysLeft across items. */
  daysLeft: number
  reorderSuggested: boolean
  nextDeliveryOn?: IsoDate
}

export interface OrderLine extends SupplyItem {
  quantity: number
}

export interface DeliveryWindow {
  date: IsoDate
  slot: 'morning' | 'afternoon' | 'evening'
}

export interface Address {
  line1: string
  line2?: string
  city: string
  state: string
  postalCode: string
}

export type OrderStatus = 'placed' | 'confirmed' | 'shipped' | 'out-for-delivery' | 'delivered'

export interface Order {
  id: Id
  patientId: Id
  kind: 'reorder' | 'travel'
  lines: OrderLine[]
  placedOn: IsoDate
  deliveryWindow: DeliveryWindow
  deliverTo: Address
  status: OrderStatus
  /** Set when kind is "travel". */
  tripId?: Id
}

/** Delivery tracking for one order (simulated Pinpoint). */
export interface Delivery {
  orderId: Id
  status: OrderStatus
  eta: IsoDate
  history: { on: IsoDate; status: OrderStatus; note?: string }[]
}

export type TripStatus =
  'requested' | 'approved' | 'order-sent' | 'confirmed' | 'completed' | 'cancelled'

export interface Trip {
  id: Id
  patientId: Id
  /** e.g. "Visiting my sister". */
  label: string
  destination: Address
  departOn: IsoDate
  returnOn: IsoDate
  status: TripStatus
  /** The pre-filled travel order, sized from the prescription and recent use. */
  orderId: Id
  approvedBy?: Id
  approvedOn?: IsoDate
  airlineLetterReady: boolean
  /** P1: the home delivery moved around the trip. */
  homeDeliveryMovedTo?: IsoDate
}

// ---- Transitional care (simulated Dynamics 365 Field Service, Phase 2, only if built) ----
export interface Visit {
  id: Id
  patientId: Id
  nurseId: Id
  kind: 'week-one' | 'follow-up'
  scheduledOn: IsoDate
  status: 'referred' | 'scheduled' | 'done'
  summary?: string
}
