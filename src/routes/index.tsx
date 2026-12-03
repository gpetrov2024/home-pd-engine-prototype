import { createFileRoute, useNavigate } from '@tanstack/react-router'
import { ChevronRight } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { useSession } from '@/app/session'
import { getRole, type Role } from '@/contracts/roles'
import { VantiveChevrons, VantiveV } from '@/ui/brand'
import { Button } from '@/ui/button'

/**
 * SIGN-IN (assigned to Grace, platform)
 *
 * Matches the Figma hero screens "Hero / Sign-in, phone" and "Hero / Sign-in,
 * desktop". Every row is a demo account; one press signs in. No password.
 */
export const Route = createFileRoute('/')({ component: SignIn })

interface DemoAccount {
  role: Role
  id: string
  /** Second line of the row: who this person is. */
  detail: string
}

// shortcut: demo accounts listed here from docs/personas.md, move to a mock service when Davin adds one
const GROUPS: readonly { label: string; accounts: readonly DemoAccount[] }[] = [
  {
    label: 'Patients and families',
    accounts: [
      { role: 'patient', id: 'maria-g', detail: 'Maria G., new to home PD' },
      { role: 'care-partner', id: 'j-burnham', detail: 'J. Burnham, Maria G.’s daughter' },
    ],
  },
  {
    label: 'Clinic',
    accounts: [
      { role: 'pd-nurse', id: 'j-alvarez', detail: 'J. Alvarez, Riverside Home Program' },
      { role: 'clinic-manager', id: 'l-li', detail: 'L. Li, Riverside Home Program' },
      { role: 'transitional-care', id: 'j-kim', detail: 'J. Kim, hospital to home' },
    ],
  },
  {
    label: 'Vantive',
    accounts: [
      {
        role: 'vantive-supply-travel',
        id: 't-tharitimanont',
        detail: 'T. Tharitimanont, supply and travel team',
      },
    ],
  },
  {
    label: 'Demo',
    accounts: [
      { role: 'presenter', id: 'presenter', detail: 'Opens every area and runs the demo clock' },
    ],
  },
]

/** The other patient personas, behind "Sign in as another patient". */
const OTHER_PATIENTS: readonly { id: string; name: string; detail: string }[] = [
  { id: 'robert-k', name: 'Robert K.', detail: '14 months on home PD' },
  { id: 'ana-p', name: 'Ana P.', detail: '8 months on home PD' },
  { id: 'tom-l', name: 'Tom L.', detail: '2 years on home PD' },
  { id: 'omar-f', name: 'Omar F.', detail: 'Day 27 on home PD' },
  { id: 'dev-s', name: 'Dev S.', detail: 'Day 42 on home PD' },
  { id: 'lena-w', name: 'Lena W.', detail: 'Day 8 on home PD' },
  { id: 'jamal-r', name: 'Jamal R.', detail: 'Day 63 on home PD' },
  { id: 'ben-w', name: 'Ben W.', detail: 'Day 85 on home PD' },
]

// Opacity of each mark in the decorative chevron pattern, one array per row (from Figma).
const PATTERN: readonly (readonly number[])[] = [
  [0.29, 0.48, 0.6, 0.6, 0.6, 0.6],
  [0.26, 0.45, 0.6, 0.6, 0.6, 0.6],
  [0.24, 0.43, 0.6, 0.6, 0.6],
  [0.21, 0.4, 0.59, 0.6, 0.6],
  [0.18, 0.38, 0.57, 0.6],
]

function SignIn() {
  const navigate = useNavigate()
  const signIn = useSession((s) => s.signIn)
  const [choosingPatient, setChoosingPatient] = useState(false)
  const heading = useRef<HTMLHeadingElement>(null)
  const firstRender = useRef(true)

  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false
      return
    }
    heading.current?.focus()
  }, [choosingPatient])

  function enter(role: Role, accountId: string) {
    signIn(role, accountId)
    void navigate({ to: getRole(role).home })
  }

  // Plum palette token, not `primary`: the brand panel stays plum in the dark theme too.
  return (
    <div className="flex min-h-[calc(100dvh-2rem)] flex-col bg-[var(--palette-plum)] lg:flex-row">
      <BrandPanel />

      <div className="flex-1 rounded-t-2xl bg-background px-5 pt-7 pb-10 lg:rounded-none lg:px-8 lg:py-10">
        <div className="mx-auto flex w-full max-w-130 flex-col gap-5">
          <div className="flex flex-col gap-1.5">
            <h1
              ref={heading}
              tabIndex={-1}
              className="text-[1.5rem] leading-7 font-semibold text-balance outline-none lg:text-title"
            >
              {choosingPatient ? 'Choose a patient' : 'Sign in to the demo'}
            </h1>
            <p className="text-muted-foreground">
              {choosingPatient ? (
                'Each patient has their own simulated treatments and supplies.'
              ) : (
                <>
                  Choose who you are.{' '}
                  <span className="hidden lg:inline">
                    Each account opens its own view, and no password is needed.
                  </span>
                  <span className="lg:hidden">No password is needed.</span>
                </>
              )}
            </p>
          </div>

          {choosingPatient ? (
            <>
              <AccountList
                rows={OTHER_PATIENTS.map((p) => ({
                  key: p.id,
                  title: p.name,
                  detail: p.detail,
                  onSelect: () => enter('patient', p.id),
                }))}
              />
              <Button
                variant="quiet"
                size="lg"
                className="self-start"
                onClick={() => setChoosingPatient(false)}
              >
                Back to all accounts
              </Button>
            </>
          ) : (
            GROUPS.map((group) => (
              <section key={group.label} aria-label={group.label} className="flex flex-col gap-2">
                <h2 className="text-sm font-medium text-muted-foreground">{group.label}</h2>
                <AccountList
                  rows={group.accounts.map((a) => ({
                    key: a.id,
                    title: getRole(a.role).label,
                    detail: a.detail,
                    onSelect: () => enter(a.role, a.id),
                  }))}
                />
                {group.label === 'Patients and families' && (
                  <Button
                    variant="quiet"
                    size="lg"
                    className="self-start"
                    onClick={() => setChoosingPatient(true)}
                  >
                    Sign in as another patient
                  </Button>
                )}
              </section>
            ))
          )}
        </div>
      </div>
    </div>
  )
}

function BrandPanel() {
  return (
    <div className="relative flex shrink-0 flex-col gap-4 overflow-hidden px-5 pt-7 pb-8 text-chrome-foreground lg:w-[600px] lg:justify-between lg:p-16">
      <ChevronPattern />
      <div className="relative flex items-center gap-2.5 lg:gap-3">
        <VantiveV className="h-[18px] w-[23px] lg:h-[25px] lg:w-[32px]" />
        <span className="text-section font-semibold lg:text-[1.75rem] lg:leading-8">Vantive</span>
      </div>
      <div className="relative flex flex-col gap-4 lg:gap-5">
        <p className="max-w-[300px] text-title font-semibold lg:max-w-[420px] lg:text-[2.5rem] lg:leading-[3.125rem]">
          Home PD Retention Engine
        </p>
        <p className="hidden max-w-[400px] text-lg leading-7 opacity-85 lg:block">
          Shows home PD care teams who needs a call today, and keeps supplies and travel on track
          for every patient.
        </p>
      </div>
      <p className="relative text-sm opacity-85 lg:text-meta">
        A Microsoft and Vantive concept prototype
        <span className="hidden lg:inline">. All patients and data are simulated.</span>
      </p>
    </div>
  )
}

/** Decorative rows of Vantive chevrons, fading in toward the edge. */
function ChevronPattern() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute top-3 left-[214px] flex flex-col gap-7 text-[var(--palette-plum-dark)] lg:top-auto lg:bottom-[120px] lg:left-[240px] lg:gap-9"
    >
      {PATTERN.map((row, r) => (
        <div key={r} className="flex gap-8 lg:gap-10" style={{ marginLeft: r * 32 }}>
          {row.map((opacity, i) => (
            <VantiveChevrons key={i} className="h-3 w-8 shrink-0" style={{ opacity }} />
          ))}
        </div>
      ))}
    </div>
  )
}

function AccountList({
  rows,
}: {
  rows: readonly { key: string; title: string; detail: string; onSelect: () => void }[]
}) {
  return (
    <ul className="overflow-hidden rounded-xl border">
      {rows.map((row) => (
        <li key={row.key} className="border-b last:border-b-0">
          <button
            type="button"
            onClick={row.onSelect}
            className="flex min-h-14 w-full items-center gap-3 py-2.5 pr-3 pl-4 text-left transition-colors duration-160 ease-brand outline-none hover:bg-accent focus-visible:rounded-lg focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset"
          >
            <span className="flex min-w-0 flex-1 flex-col gap-0.5 break-words">
              <span className="font-medium">{row.title}</span>
              <span className="text-sm text-muted-foreground">{row.detail}</span>
            </span>
            <ChevronRight aria-hidden="true" className="size-4 shrink-0 text-muted-foreground" />
          </button>
        </li>
      ))}
    </ul>
  )
}
