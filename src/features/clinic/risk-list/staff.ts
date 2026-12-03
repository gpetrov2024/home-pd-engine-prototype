/**
 * STAND-IN until the mock API sends staff names. Matches the demo staff in
 * docs/personas.md and the seed (src/mocks/seed/people.ts).
 */

/** The PD nurse whose calls this screen shows (J. Alvarez). */
export const NURSE_ID = 'staff-nurse'

/** The most flags one nurse gets in a week. Same as the engine's FLAG_CAP_PER_NURSE_PER_WEEK. */
export const FLAG_LIMIT = 10

export const STAFF: Record<string, { name: string; role: string }> = {
  'staff-nurse': { name: 'J. Alvarez', role: 'PD nurse' },
  'staff-manager': { name: 'L. Li', role: 'clinic manager' },
}
