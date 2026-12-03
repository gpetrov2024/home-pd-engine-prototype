import { Link, useNavigate } from '@tanstack/react-router'
import type { ReactNode } from 'react'
import { getRole } from '@/contracts/roles'
import { emit } from '@/engine/events'
import { modulesFor } from './registry'
import { useSession } from './session'
import { useApplyTheme } from './theme'
import { ThemeSwitch } from './ThemeSwitch'

/**
 * APP SHELL (assigned to Grace, platform)
 *
 * Deliberately plain. Visual design comes from the team's Figma hero screens
 * and DESIGN.md. Keep the demo banner on every screen.
 */
export function Shell({ children }: { children: ReactNode }) {
  const navigate = useNavigate()
  const { role, showPhases, releaseView, signOut, setShowPhases, setReleaseView } = useSession()
  const nav = role ? modulesFor(role, releaseView) : []
  // MyPD draws its own app bar and tab bar, so patients and care partners skip
  // the shared header (issue #67). They only ever see /patient/**.
  const sharedHeader = role !== null && getRole(role).area !== 'patient'
  useApplyTheme()

  return (
    <div className="min-h-screen">
      <div
        role="note"
        className="flex flex-wrap gap-x-2 border-b border-simulated-border bg-simulated px-5 py-1.5 text-meta text-simulated-foreground"
      >
        <span className="font-medium">Demo environment</span>
        <span className="sm:hidden">All data is simulated</span>
        <span className="hidden sm:inline">All patients, clinics and data are simulated</span>
      </div>

      {/* Signed out, the sign-in screen carries its own brand header, and MyPD has
          its own app bar. Rows wrap instead of overflowing, and every control is
          at least 44px tall. */}
      {sharedHeader && (
        <header className="border-b px-4 py-2 text-sm">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
            <span className="font-semibold">Home PD Retention Engine (prototype)</span>
            <div className="ml-auto flex flex-wrap items-center gap-3">
              <ThemeSwitch />
              <span className="text-muted-foreground">{getRole(role).label}</span>
              <button
                type="button"
                className="min-h-11 rounded border border-input px-3 hover:bg-accent"
                onClick={() => {
                  signOut()
                  void navigate({ to: '/' })
                }}
              >
                Switch account
              </button>
            </div>
          </div>

          <nav aria-label="Modules" className="mt-1 flex flex-wrap gap-x-4">
            {nav.map((m) => (
              <Link
                key={m.id}
                to={m.path}
                className="inline-flex min-h-11 items-center underline-offset-4 hover:underline"
              >
                {m.label}
                {showPhases && (
                  <span className="ml-1 rounded border px-1 text-[10px] uppercase">
                    {m.phase}
                    {m.complianceReview ? ', compliance review' : ''}
                  </span>
                )}
              </Link>
            ))}
          </nav>

          {role === 'presenter' && (
            <div
              role="group"
              aria-label="Presenter controls"
              className="mt-1 flex flex-wrap items-center gap-3 border-t pt-2"
            >
              <label className="inline-flex min-h-11 items-center gap-2">
                <input
                  type="checkbox"
                  className="size-5"
                  checked={showPhases}
                  onChange={(e) => setShowPhases(e.target.checked)}
                />
                Show release phases
              </label>
              <select
                aria-label="Release view"
                value={releaseView}
                onChange={(e) => setReleaseView(e.target.value as 'full' | 'v1')}
                className="min-h-11 rounded border border-input bg-background px-2"
              >
                <option value="full">Full vision</option>
                <option value="v1">v1 pilot only</option>
              </select>
              <button
                type="button"
                className="min-h-11 rounded border border-input px-3 hover:bg-accent"
                onClick={() => emit('demo.reset', {})}
              >
                Reset demo
              </button>
            </div>
          )}
        </header>
      )}

      <main className="min-w-0">{children}</main>
    </div>
  )
}
