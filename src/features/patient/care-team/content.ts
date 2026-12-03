import type { CarePartner } from '@/contracts/domain'
import { carePartnerLabel, firstName } from '../home/content'

/** On-screen text and checks for the MyPD care team screen (owner: Dylan). */

export const NAME_MAX = 60
export const RELATIONSHIP_MAX = 40

/** What a care partner can do once added (J2-B1-d), in the patient's words. */
export const CARE_PARTNER_CAN = [
  'See your treatments and supplies in MyPD',
  'Confirm a supply reorder for you',
  'Get delivery and trip alerts',
] as const

/** The same list, said to the care partner. */
export const CARE_PARTNER_CAN_YOU = (patientName: string) =>
  [
    `See ${firstName(patientName)}’s treatments and supplies in MyPD`,
    `Confirm a supply reorder for ${firstName(patientName)}`,
    'Get delivery and trip alerts',
  ] as const

export interface CarePartnerDraft {
  name: string
  relationship: string
}

export interface CarePartnerErrors {
  name?: string
  relationship?: string
}

/** The check before saving. Returns the trimmed care partner, or the errors to show. */
export function checkCarePartner(draft: CarePartnerDraft): {
  errors: CarePartnerErrors
  carePartner?: CarePartner
} {
  const name = draft.name.trim()
  const relationship = draft.relationship.trim()
  const errors: CarePartnerErrors = {}
  if (!name) errors.name = 'Add their name.'
  else if (name.length > NAME_MAX) errors.name = `Use ${NAME_MAX} characters or fewer.`
  if (!relationship)
    errors.relationship = 'Add how they’re related to you, like daughter or friend.'
  else if (relationship.length > RELATIONSHIP_MAX) {
    errors.relationship = `Use ${RELATIONSHIP_MAX} characters or fewer.`
  }
  if (errors.name || errors.relationship) return { errors }
  // Stored with a capital first letter, like the seed ("Daughter").
  const cap = relationship.charAt(0).toUpperCase() + relationship.slice(1)
  return { errors, carePartner: { name, relationship: cap } }
}

/** "J. Burnham, your daughter", or "Your wife" when there's no separate name. */
export function carePartnerWithRelationship(carePartner: CarePartner): string {
  const label = carePartnerLabel(carePartner)
  return label === carePartner.name
    ? `${label}, your ${carePartner.relationship.toLowerCase()}`
    : label
}

export type SavedChange = 'added' | 'changed' | 'removed'

/** The calm message after a save, read out once. */
export function savedMessage(change: SavedChange, carePartner: CarePartner): string {
  const who = carePartnerLabel(carePartner)
  if (change === 'added') {
    return `${who} is your care partner now. They can see your updates and get delivery and trip alerts.`
  }
  if (change === 'changed') return `Saved. ${who} is still your care partner.`
  return `${who} is no longer your care partner and won’t see your updates. You can add someone again here at any time.`
}
