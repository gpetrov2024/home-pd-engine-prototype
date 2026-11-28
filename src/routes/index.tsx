import { createFileRoute, useNavigate } from '@tanstack/react-router'
import { useSession } from '@/app/session'
import { ROLES } from '@/contracts/roles'

/**
 * SIGN-IN AND ROLE PICKER (assigned to Grace, platform)
 *
 * Functional placeholder only. The real screen (Vantive-branded sign-in, then
 * "I am a...", then a demo account) is one of the team's Figma hero screens.
 * Demo accounts per role come from docs/personas.md once Dylan fills it in.
 */
export const Route = createFileRoute('/')({ component: SignIn })

function SignIn() {
  const navigate = useNavigate()
  const signIn = useSession((s) => s.signIn)

  return (
    <div className="mx-auto max-w-md px-4 py-6 sm:p-8">
      <h1 className="text-2xl font-semibold">Sign in</h1>
      <p className="mt-1 text-sm text-muted-foreground">
        Placeholder. Design comes from the Figma hero screen.
      </p>
      <h2 className="mt-6 font-medium">I am a…</h2>
      <ul className="mt-2 grid gap-2">
        {ROLES.map((role) => (
          <li key={role.id}>
            <button
              type="button"
              className="min-h-11 w-full rounded border border-input px-3 py-2 text-left hover:bg-accent"
              onClick={() => {
                signIn(role.id)
                void navigate({ to: role.home })
              }}
            >
              {role.label}
            </button>
          </li>
        ))}
      </ul>
    </div>
  )
}
