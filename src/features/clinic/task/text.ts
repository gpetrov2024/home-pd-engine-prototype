import type { CarePartner } from '@/contracts/domain'

/**
 * "J. Burnham, daughter". Some seed care partners have no name of their own
 * (the name is just "Wife"), so that case shows the relationship once.
 */
export function carePartnerLabel({ name, relationship }: CarePartner): string {
  if (name.trim().toLowerCase() === relationship.trim().toLowerCase()) return relationship
  return `${name}, ${relationship.toLowerCase()}`
}

/** The calm confirmation after a save (peak-end rule): what happened and where things stand. */
export function savedText(action: 'logged' | 'dismissed' | 'exited', name: string): string {
  // Demo names end in an initial ("Maria G."), so don't add a second period.
  const sentence = (text: string) => (text.endsWith('.') ? text : `${text}.`)
  if (action === 'logged') return `${sentence(`Contact logged for ${name}`)} The task is closed.`
  if (action === 'exited') {
    return `${sentence(`Exit recorded for ${name}`)} They’re off your lists and no longer scored.`
  }
  return `${name} is marked as not at risk and is off today’s list. The task is closed.`
}
