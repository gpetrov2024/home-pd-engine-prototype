import type { Address, IsoDate, Trip } from '@/contracts/domain'
import { formatDay } from '../risk-list/header-parts'
import { daysBetween } from '../risk-list/rows'

/** On-screen text for the Trips page (J3-X-a). */

const sentence = (text: string) => (text.endsWith('.') ? text : `${text}.`)

/** "Fri, Jul 10 to Fri, Jul 17, 7 nights" */
export function tripDates(departOn: IsoDate, returnOn: IsoDate): string {
  const nights = daysBetween(departOn, returnOn)
  return `${formatDay(departOn)} to ${formatDay(returnOn)}, ${nights}\u00a0${nights === 1 ? 'night' : 'nights'}`
}

/** "Springfield, IL" */
export const placeText = (address: Address) => `${address.city}, ${address.state}`

/** The airline letter, in plain words. The nurse reads it before approving. */
export function airlineLetter(name: string, trip: Trip, nurse: string): string[] {
  return [
    'To the airline,',
    `${sentence(name)} has kidney failure and is treated at home with peritoneal dialysis (PD) every night. They are traveling ${tripDates(trip.departOn, trip.returnOn)}.`,
    'They need to carry a dialysis cycler and medical supplies with them. Please let them bring these on board as medical equipment.',
    `${nurse}, PD nurse, Riverside Home Program`,
  ]
}

/** "Trip and airline letter approved for Maria G." */
export const approvedText = (name: string) =>
  sentence(`Trip and airline letter approved for ${name}`)

/** "1 trip waiting for you" */
export const waitingText = (count: number) =>
  `${count} ${count === 1 ? 'trip' : 'trips'} waiting for you`
