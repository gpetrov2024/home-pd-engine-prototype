import type { Role } from '@/contracts/roles'

/**
 * DEMO ACCOUNTS (assigned to Grace, platform)
 *
 * The people a presenter can sign in as, from docs/personas.md. The sign-in
 * screen lists them, and the app shell shows the signed-in person's name.
 */

export interface DemoAccount {
  role: Role
  id: string
  /** Name as the shell shows it, e.g. "J. Alvarez". */
  name: string
  /** Second line of the sign-in row: who this person is. */
  detail: string
}

// shortcut: demo accounts listed here from docs/personas.md, move to a mock service when Davin adds one
export const ACCOUNT_GROUPS: readonly { label: string; accounts: readonly DemoAccount[] }[] = [
  {
    label: 'Patients and families',
    accounts: [
      { role: 'patient', id: 'maria-g', name: 'Maria G.', detail: 'Maria G., new to home PD' },
      {
        role: 'care-partner',
        id: 'j-burnham',
        name: 'J. Burnham',
        detail: 'J. Burnham, Maria G.’s daughter',
      },
    ],
  },
  {
    label: 'Clinic',
    accounts: [
      {
        role: 'pd-nurse',
        id: 'j-alvarez',
        name: 'J. Alvarez',
        detail: 'J. Alvarez, Riverside Home Program',
      },
      {
        role: 'clinic-manager',
        id: 'l-li',
        name: 'L. Li',
        detail: 'L. Li, Riverside Home Program',
      },
      {
        role: 'transitional-care',
        id: 'j-kim',
        name: 'J. Kim',
        detail: 'J. Kim, hospital to home',
      },
    ],
  },
  {
    label: 'Vantive',
    accounts: [
      {
        role: 'vantive-supply-travel',
        id: 't-tharitimanont',
        name: 'T. Tharitimanont',
        detail: 'T. Tharitimanont, supply and travel team',
      },
    ],
  },
  {
    label: 'Demo',
    accounts: [
      {
        role: 'presenter',
        id: 'presenter',
        name: 'Presenter',
        detail: 'Opens every area and runs the demo clock',
      },
    ],
  },
]

/** The signed-in person's name, or null when the account isn't one of the listed ones. */
export function accountName(accountId: string | null): string | null {
  for (const group of ACCOUNT_GROUPS) {
    const found = group.accounts.find((a) => a.id === accountId)
    if (found) return found.name
  }
  return null
}
