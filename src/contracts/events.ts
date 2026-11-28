/**
 * CROSS-MODULE EVENTS (assigned to Davin, engine, and reviewed by Grace, platform)
 *
 * When something happens in one area that another area must react to
 * (a patient requests a trip and the nurse must approve it), the sending module
 * publishes an event and the receiving module subscribes. Modules never import
 * each other's internals or edit each other's files.
 *
 * Add event names here in a small PR before using them. Payload shapes are
 * TODO for the contracts PR.
 */

export interface EventMap {
  // Examples to fill in during the contracts PR:
  // 'trip.requested': { tripId: string; patientId: string }
  // 'reorder.confirmed': { orderId: string; patientId: string }
  // 'consent.withdrawn': { patientId: string }
  // 'task.escalated': { taskId: string }
  'demo.reset': Record<string, never>
}

export type EventName = keyof EventMap
