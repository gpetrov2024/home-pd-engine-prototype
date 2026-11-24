import type { EventMap, EventName } from '@/contracts/events'

/**
 * EVENT BUS (owner: engine / Davin)
 *
 * Tiny typed publish/subscribe. Lets the patient side and the clinic side react
 * to each other without importing each other's code.
 *
 *   const off = on('trip.requested', (e) => ...)   // in the receiving module
 *   emit('trip.requested', { tripId, patientId })  // in the sending module
 */

type Handler<K extends EventName> = (payload: EventMap[K]) => void

const handlers = new Map<EventName, Set<Handler<EventName>>>()

export function on<K extends EventName>(name: K, handler: Handler<K>): () => void {
  const set = handlers.get(name) ?? new Set()
  set.add(handler as Handler<EventName>)
  handlers.set(name, set)
  return () => set.delete(handler as Handler<EventName>)
}

export function emit<K extends EventName>(name: K, payload: EventMap[K]): void {
  handlers.get(name)?.forEach((handler) => handler(payload))
}
