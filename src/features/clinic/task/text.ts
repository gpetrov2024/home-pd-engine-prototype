import type { CarePartner } from '@/contracts/domain'

/**
 * "J. Burnham, daughter". Some seed care partners have no name of their own
 * (the name is just "Wife"), so that case shows the relationship once.
 */
export function carePartnerLabel({ name, relationship }: CarePartner): string {
  if (name.trim().toLowerCase() === relationship.trim().toLowerCase()) return relationship
  return `${name}, ${relationship.toLowerCase()}`
}
