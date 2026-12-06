/**
 * CROSS-MODULE EVENTS (assigned to Davin, engine, and reviewed by Grace, platform)
 *
 * When something happens in one area that another area must react to
 * (a patient requests a trip and the nurse must approve it), the sending module
 * publishes an event with emit() from src/engine/events.ts and the receiving
 * module subscribes with on(). Modules never import each other's internals or
 * edit each other's files.
 *
 * Events carry IDs, not whole records. A screen that hears an event refetches
 * the record from the mock API. Add new event names here in a small PR, through
 * a "Shared change request" issue, before using them.
 */

import type {
  CarePartner,
  ContactPreference,
  ExitReasonCode,
  Id,
  IsoDate,
  MessageSender,
  OrderStatus,
  OutcomeAction,
  RiskLevel,
  SimClock,
} from './domain'

export interface EventMap {
  /** The presenter moved the clock forward. The engine runs the nightly chain. */
  'sim.day.advanced': SimClock
  'night.recorded': { patientId: Id; treatmentId: Id; date: IsoDate }
  'score.computed': { patientId: Id; date: IsoDate; score: number; level: RiskLevel }
  'flag.raised': { flagId: Id; taskId: Id; patientId: Id; level: RiskLevel }
  'task.escalated': { taskId: Id; patientId: Id; escalatedTo: Id }
  /** Also covers "not at risk" dismissals (action "not-at-risk"). */
  'task.closed': { taskId: Id; flagId: Id; patientId: Id; outcomeId: Id; action: OutcomeAction }
  /** The engine stops scoring the patient and closes their open task (no outcome: the exit reason is the label). */
  'patient.exited': { patientId: Id; reason: ExitReasonCode; date: IsoDate }
  /** Sent by the engine (simulated Sharesource), usually from a demo scenario. The clinic shows the baseline reset. */
  'prescription.changed': { patientId: Id; prescriptionId: Id; effectiveFrom: IsoDate }
  /** The engine stops scoring the patient and closes their open task, as for an exit. */
  'consent.withdrawn': { patientId: Id; date: IsoDate }
  /**
   * The patient added, changed or removed their care partner in MyPD (null when
   * removed). Carries the care partner itself, unlike other events: it has no ID
   * of its own and MyPD holds the only copy, so there is no record to refetch.
   */
  'carePartner.changed': { patientId: Id; carePartner: CarePartner | null; date: IsoDate }
  /**
   * A care message was sent through the simulated Azure Communication Services.
   * Sent by MyPD (patient or care partner) or the clinic (nurse). Never closes a
   * task or stops the 5-day clock: only a logged outcome does.
   */
  'message.sent': { messageId: Id; patientId: Id; from: MessageSender }
  /** The nurse opened a patient's unread messages. */
  'message.read': { patientId: Id }
  /** The patient chose how the care team should reach them. */
  'contactPreference.changed': { patientId: Id; preference: ContactPreference }
  'reorder.confirmed': { orderId: Id; patientId: Id }
  'trip.requested': { tripId: Id; patientId: Id; orderId: Id }
  'trip.approved': { tripId: Id; patientId: Id; approvedBy: Id }
  'delivery.updated': { orderId: Id; patientId: Id; status: OrderStatus }
  /** Scenario ids are listed in src/engine/scenarios.ts, e.g. "escalate-tom". */
  'demo.scenario': { scenarioId: string }
  'demo.reset': Record<string, never>
}

export type EventName = keyof EventMap
