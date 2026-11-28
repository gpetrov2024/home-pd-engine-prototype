import { Link, useNavigate } from '@tanstack/react-router'
import type { ReactNode } from 'react'
import { getRole } from '@/contracts/roles'
import { emit } from '@/engine/events'
import { modulesFor } from './registry'
import { useSession } from './session'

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

  return (
    <div className="min-h-screen">
      <div role="note" className="bg-muted px-4 py-1 text-center text-xs text-muted-foreground">
        Demo environment. All patients, data and integrations are simulated.
      </div>

      {role && (
        <header className="flex flex-wrap items-center gap-4 border-b px-4 py-2 text-sm">
          <span className="font-semibold">Home PD Retention Engine (prototype)</span>
          <nav aria-label="Modules" className="flex flex-wrap gap-3">
            {nav.map((m) => (
              <Link key={m.id} to={m.path} className="underline-offset-4 hover:underline">
                {m.label}
                {showPhases && (
                  <span className="ml-1 rounded border px-1 text-[10px] uppercase">
                    {m.phase}
                    {m.complianceReview ? ' · compliance review' : ''}
                  </span>
                )}
              </Link>
            ))}
          </nav>

          <div className="ml-auto flex items-center gap-3">
            {role === 'presenter' && (
              <>
                <label className="flex items-center gap-1">
                  <input
                    type="checkbox"
                    checked={showPhases}
                    onChange={(e) => setShowPhases(e.target.checked)}
                  />
                  Show release phases
                </label>
                <select
                  aria-label="Release view"
                  value={releaseView}
                  onChange={(e) => setReleaseView(e.target.value as 'full' | 'v1')}
                  className="rounded border px-1"
                >
                  <option value="full">Full vision</option>
                  <option value="v1">v1 pilot only</option>
                </select>
                <button
                  type="button"
                  className="rounded border px-2"
                  onClick={() => emit('demo.reset', {})}
                >
                  Reset demo
                </button>
              </>
            )}
            <span className="text-muted-foreground">{getRole(role).label}</span>
            <button
              type="button"
              className="rounded border px-2"
              onClick={() => {
                signOut()
                void navigate({ to: '/' })
              }}
            >
              Switch account
            </button>
          </div>
        </header>
      )}

      <main>{children}</main>
    </div>
  )
}
