import { createFileRoute, useNavigate } from '@tanstack/react-router'
import { useEffect, useRef, useState } from 'react'
import { useSession } from '@/app/session'
import { ROLES, type Role } from '@/contracts/roles'
import { Button } from '@/ui/button'

/**
 * SIGN-IN AND ROLE PICKER (assigned to Grace, platform)
 *
 * Two short steps, no password: "I am a…" (role), then a demo account.
 * Question this screen answers: who am I in this demo?
 */
export const Route = createFileRoute('/')({ component: SignIn })

interface DemoAccount {
  id: string
  name: string
  detail: string
}

// shortcut: demo accounts listed here from docs/personas.md, move to a mock service when Davin adds one
const ACCOUNTS: Record<Role, readonly DemoAccount[]> = {
  patient: [
    { id: 'maria-g', name: 'Maria G.', detail: 'New patient, week 3' },
    { id: 'robert-k', name: 'Robert K.', detail: '14 months on PD' },
    { id: 'ana-p', name: 'Ana P.', detail: '8 months on PD' },
    { id: 'tom-l', name: 'Tom L.', detail: '2 years on PD' },
    { id: 'omar-f', name: 'Omar F.', detail: 'Day 27' },
    { id: 'dev-s', name: 'Dev S.', detail: 'Day 42' },
    { id: 'lena-w', name: 'Lena W.', detail: 'Day 8' },
    { id: 'jamal-r', name: 'Jamal R.', detail: 'Day 63' },
    { id: 'ben-w', name: 'Ben W.', detail: 'Day 85' },
  ],
  'care-partner': [{ id: 'j-burnham', name: 'J. Burnham', detail: 'Care partner for Maria G.' }],
  'pd-nurse': [{ id: 'j-alvarez', name: 'J. Alvarez', detail: 'Clinic PD nurse' }],
  'clinic-manager': [{ id: 'l-li', name: 'L. Li', detail: 'Clinic manager' }],
  'transitional-care': [{ id: 'j-kim', name: 'J. Kim', detail: 'Transitional care nurse' }],
  'vantive-supply-travel': [
    { id: 't-tharitimanont', name: 'T. Tharitimanont', detail: 'Vantive supply and travel' },
  ],
  presenter: [{ id: 'presenter', name: 'Presenter', detail: 'Can open every area' }],
}

/** The single Vantive V (23 x 18). Keep its shape and scale it evenly. */
function VantiveMark() {
  return (
    <svg aria-hidden="true" viewBox="0 0 23 18" className="h-[18px] w-[23px] shrink-0 text-brand">
      <path fill="currentColor" d="M0 0h6l5.5 10.5L17 0h6L14.5 18h-6z" />
    </svg>
  )
}

function Choice({
  name,
  value,
  checked,
  onChange,
  label,
  detail,
}: {
  name: string
  value: string
  checked: boolean
  onChange: () => void
  label: string
  detail?: string
}) {
  return (
    <label className="flex min-h-13 cursor-pointer items-center gap-3 rounded-lg border border-input bg-background px-3 py-2 has-[:checked]:border-primary has-[:checked]:bg-selected has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ring has-[:focus-visible]:ring-offset-2 has-[:focus-visible]:ring-offset-background">
      <input
        type="radio"
        name={name}
        value={value}
        checked={checked}
        onChange={onChange}
        className="size-5 shrink-0 accent-primary"
      />
      <span className="min-w-0">
        <span className="block text-base break-words">{label}</span>
        {detail ? (
          <span className="block text-sm break-words text-muted-foreground">{detail}</span>
        ) : null}
      </span>
    </label>
  )
}

function SignIn() {
  const navigate = useNavigate()
  const signIn = useSession((s) => s.signIn)
  const [roleId, setRoleId] = useState<Role | null>(null)
  const [step, setStep] = useState<1 | 2>(1)
  const [accountId, setAccountId] = useState<string | null>(null)
  const headingRef = useRef<HTMLHeadingElement>(null)
  const changedStep = useRef(false)

  const role = ROLES.find((r) => r.id === roleId) ?? null
  const accounts = roleId ? ACCOUNTS[roleId] : []
  const account = accounts.find((a) => a.id === accountId) ?? null

  useEffect(() => {
    if (changedStep.current) headingRef.current?.focus()
    changedStep.current = true
  }, [step])

  function pickRole(next: Role) {
    setRoleId(next)
    setAccountId(ACCOUNTS[next][0]?.id ?? null)
  }

  return (
    <div className="mx-auto flex w-full max-w-110 flex-col gap-8 px-5 py-8 sm:py-12">
      <header className="flex flex-col gap-2">
        <div className="flex min-w-0 items-center gap-3">
          <VantiveMark />
          <p className="min-w-0 text-card-title font-semibold">Home PD Retention Engine</p>
        </div>
        <p className="text-sm text-muted-foreground">Demo environment. Simulated data only.</p>
      </header>

      {step === 1 ? (
        <form
          className="flex flex-col gap-6"
          onSubmit={(e) => {
            e.preventDefault()
            if (roleId) setStep(2)
          }}
        >
          <h1
            ref={headingRef}
            tabIndex={-1}
            className="text-title font-semibold text-balance outline-none"
          >
            Sign in to the demo
          </h1>
          <fieldset className="flex min-w-0 flex-col gap-2">
            <legend className="mb-3 text-section font-semibold">I am a…</legend>
            {ROLES.map((r) => (
              <Choice
                key={r.id}
                name="role"
                value={r.id}
                checked={roleId === r.id}
                onChange={() => pickRole(r.id)}
                label={r.label}
              />
            ))}
          </fieldset>
          <div className="flex flex-col gap-2">
            <Button type="submit" size="lg" forward disabled={!roleId}>
              Continue
            </Button>
            {!roleId ? (
              <p className="text-sm text-muted-foreground">Choose a role to continue</p>
            ) : null}
          </div>
        </form>
      ) : (
        <form
          className="flex flex-col gap-6"
          onSubmit={(e) => {
            e.preventDefault()
            if (!role || !account) return
            signIn(role.id, account.id)
            void navigate({ to: role.home })
          }}
        >
          <h1
            ref={headingRef}
            tabIndex={-1}
            className="text-title font-semibold text-balance outline-none"
          >
            Choose an account
          </h1>
          <fieldset className="flex min-w-0 flex-col gap-2">
            <legend className="mb-3 text-base text-muted-foreground">
              Demo accounts: {role?.label}
            </legend>
            {accounts.length === 0 ? (
              <p className="text-base">No demo accounts for this role yet.</p>
            ) : (
              accounts.map((a) => (
                <Choice
                  key={a.id}
                  name="account"
                  value={a.id}
                  checked={accountId === a.id}
                  onChange={() => setAccountId(a.id)}
                  label={a.name}
                  detail={a.detail}
                />
              ))
            )}
          </fieldset>
          <div className="flex flex-col gap-2">
            <Button type="submit" size="lg" forward disabled={!account}>
              {account ? `Sign in as ${account.name}` : 'Sign in'}
            </Button>
            <Button type="button" variant="quiet" size="lg" onClick={() => setStep(1)}>
              Back
            </Button>
          </div>
        </form>
      )}
    </div>
  )
}
