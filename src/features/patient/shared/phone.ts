/** Riverside Home Program's number. Fictional, from the reserved 555-01xx range. */
export const CARE_TEAM_PHONE = '(555) 010-0100'

export const telHref = (phone: string) => `tel:${phone.replace(/\D/g, '')}`
