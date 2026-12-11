import { Link, useNavigate, useRouterState } from '@tanstack/react-router'
import { LogOut, Settings } from 'lucide-react'
import { Popover } from 'radix-ui'
import { type ReactNode, useState } from 'react'
import type { ModuleManifest } from '@/contracts/manifest'
import { getRole } from '@/contracts/roles'
import { resetDemo, useSimulation } from '@/engine/simulation'
import { VantiveV } from '@/ui/brand'
import { Button } from '@/ui/button'
import { PhaseTag } from '@/ui/phase-tag'
import { UnreadMessagesCount } from './nav-badges'
import { accountName } from './accounts'
import { modulesFor } from './registry'
import { useSession } from './session'
import { useApplyTheme } from './theme'
import { ThemeSwitch } from './ThemeSwitch'

/**
 * APP SHELL (assigned to Grace, platform)
 *
 * Desktop roles (clinic, Vantive, presenter) get a left rail from 1024px up:
 * the Vantive V, who is signed in, the modules with their icons, and a
 * settings menu at the bottom. Below 1024px the same parts sit in a top bar
 * with the modules in a row that wraps. MyPD draws its own app bar and tab
 * bar, so patients and care partners skip the shared frame (issue #67).
 * Keep the demo banner on every screen.
 */
export function Shell({ children }: { children: ReactNode }) {
  const { role, accountId, releaseView } = useSession()
  const nav = role ? modulesFor(role, releaseView) : []
  const sharedFrame = role !== null && getRole(role).area !== 'patient'
  useApplyTheme()

  return (
    <div className="min-h-dvh">
      {/* Presenter text, so it stays English (and says so) when MyPD is in Spanish. */}
      <div
        role="note"
        lang="en"
        className={`flex flex-wrap gap-x-2 border-b border-simulated-border bg-simulated px-5 pt-[max(0.375rem,env(safe-area-inset-top))] pb-1.5 text-meta text-simulated-foreground ${sharedFrame ? 'lg:sticky lg:top-0 lg:z-40 lg:h-8 lg:items-center lg:py-0' : ''}`}
      >
        <span className="font-medium">Demo environment</span>
        <span className="sm:hidden">All data is simulated</span>
        <span className="hidden sm:inline">All patients, clinics and data are simulated</span>
      </div>

      {sharedFrame && role ? (
        <div className="lg:grid lg:grid-cols-[15rem_minmax(0,1fr)]">
          {/* Rail, 1024px and up. The demo banner is sticky and 32px tall here, so the
              rail starts under it and fills the rest of the viewport. */}
          <aside className="sticky top-8 hidden h-[calc(100dvh-2rem)] flex-col gap-6 overflow-y-auto border-r bg-background px-3 py-5 lg:flex">
            <HomeMark home={getRole(role).home} />
            <Identity name={accountName(accountId)} roleLabel={getRole(role).label} />
            <ModuleNav modules={nav} layout="rail" />
            <div className="mt-auto flex flex-col gap-3">
              {role === 'presenter' && <PresenterControls layout="rail" />}
              <SettingsMenu />
            </div>
          </aside>

          {/* Top bar, below 1024px */}
          <header className="border-b px-4 py-2 lg:hidden">
            <div className="flex items-center gap-3">
              <HomeMark home={getRole(role).home} />
              <div className="ml-auto flex min-w-0 items-center gap-3">
                <span className="hidden min-w-0 truncate text-sm text-muted-foreground sm:inline">
                  {identityLine(accountName(accountId), getRole(role).label)}
                </span>
                <SettingsMenu compact />
              </div>
            </div>
            <ModuleNav modules={nav} layout="bar" />
            {role === 'presenter' && <PresenterControls layout="bar" />}
          </header>

          <main className="min-w-0">{children}</main>
        </div>
      ) : (
        <main className="min-w-0">{children}</main>
      )}
    </div>
  )
}

/** "J. Alvarez, Clinic PD nurse", or just "Presenter" when the name is the role. */
function identityLine(name: string | null, roleLabel: string): string {
  return name && name !== roleLabel ? `${name}, ${roleLabel}` : roleLabel
}

function HomeMark({ home }: { home: string }) {
  return (
    <Link
      to={home}
      className="inline-flex min-h-11 items-center gap-3 rounded-md px-2 outline-none focus-visible:ring-2 focus-visible:ring-ring"
    >
      <VantiveV className="h-[18px] w-[23px] shrink-0 text-primary" />
      <span className="flex flex-col leading-tight">
        <span className="text-sm font-semibold">Home PD</span>
        <span className="text-meta text-muted-foreground">Retention Engine</span>
      </span>
    </Link>
  )
}

/** Who is signed in. Names come from docs/personas.md. The tools show the name only, no photo
 * or initials badge (persona photos are for sign-in and MyPD, DESIGN.md §5). */
function Identity({ name, roleLabel }: { name: string | null; roleLabel: string }) {
  return (
    <div className="border-y px-2 py-3">
      <p className="text-sm font-medium">{name ?? roleLabel}</p>
      {name && name !== roleLabel && <p className="text-meta text-muted-foreground">{roleLabel}</p>}
    </div>
  )
}

const AREA_LABELS: Record<string, string> = {
  clinic: 'Clinic',
  patient: 'MyPD',
  vantive: 'Vantive',
  'under-the-hood': 'Demo',
}

/** Modules grouped by area. Only the presenter sees more than one area, so only they get headings. */
function groupByArea(modules: ModuleManifest[]): { area: string; modules: ModuleManifest[] }[] {
  const groups: { area: string; modules: ModuleManifest[] }[] = []
  for (const m of modules) {
    const area = m.path.split('/')[1] ?? ''
    const group = groups.find((g) => g.area === area)
    if (group) group.modules.push(m)
    else groups.push({ area, modules: [m] })
  }
  return groups
}

function ModuleNav({ modules, layout }: { modules: ModuleManifest[]; layout: 'rail' | 'bar' }) {
  const showPhases = useSession((s) => s.showPhases)
  const rail = layout === 'rail'
  const groups = groupByArea(modules)
  const headed = groups.length > 1

  return (
    <nav aria-label="Modules" className={rail ? 'flex flex-col gap-4' : 'mt-1 flex flex-col gap-1'}>
      {groups.map((group) => (
        <div
          key={group.area}
          className={rail ? 'flex flex-col gap-1' : 'flex flex-wrap items-center gap-x-1'}
        >
          {headed && (
            <p
              id={`nav-${layout}-${group.area}`}
              className={
                rail
                  ? 'px-3 text-meta text-muted-foreground'
                  : 'pr-1 text-meta text-muted-foreground'
              }
            >
              {AREA_LABELS[group.area] ?? group.area}
            </p>
          )}
          <ul
            aria-labelledby={headed ? `nav-${layout}-${group.area}` : undefined}
            className={rail ? 'flex flex-col gap-1' : 'flex flex-wrap gap-x-1 gap-y-1'}
          >
            {group.modules.map((m) => {
              const Icon = m.icon
              return (
                <li key={m.id}>
                  <Link
                    to={m.path}
                    activeOptions={{ exact: true, includeSearch: false }}
                    activeProps={{
                      'aria-current': 'page',
                      className: 'bg-selected font-medium text-selected-foreground',
                    }}
                    inactiveProps={{
                      className:
                        'text-muted-foreground hover:bg-accent hover:text-accent-foreground',
                    }}
                    className={`flex min-h-11 items-center gap-3 rounded-md text-sm outline-none transition-[background-color,color] duration-160 ease-brand focus-visible:ring-2 focus-visible:ring-ring ${rail ? 'px-3' : 'px-2.5'}`}
                  >
                    {Icon ? (
                      <Icon aria-hidden="true" strokeWidth={1.75} className="size-5 shrink-0" />
                    ) : (
                      rail && <span aria-hidden="true" className="size-5 shrink-0" />
                    )}
                    <span className="min-w-0">
                      {m.label}
                      {showPhases && (
                        <span className="ml-2 inline-flex items-center gap-1">
                          <PhaseTag phase={m.phase} />
                          {m.complianceReview && (
                            <span className="text-meta text-muted-foreground">
                              compliance review
                            </span>
                          )}
                        </span>
                      )}
                    </span>
                    {m.id === 'clinic-messages' && <UnreadMessagesCount />}
                  </Link>
                </li>
              )
            })}
          </ul>
        </div>
      ))}
    </nav>
  )
}

/** Theme and Switch account, out of the way of the work but one press from anywhere. */
function SettingsMenu({ compact = false }: { compact?: boolean }) {
  const navigate = useNavigate()
  const { role, accountId, signOut } = useSession()

  return (
    <Popover.Root>
      <Popover.Trigger asChild>
        {compact ? (
          <Button variant="quiet" size="icon" aria-label="Settings and account">
            <Settings strokeWidth={1.75} />
          </Button>
        ) : (
          <button
            type="button"
            className="flex min-h-11 w-full items-center gap-3 rounded-md px-3 text-sm text-muted-foreground outline-none transition-[background-color,color] duration-160 ease-brand hover:bg-accent hover:text-accent-foreground focus-visible:ring-2 focus-visible:ring-ring data-[state=open]:bg-accent"
          >
            <Settings aria-hidden="true" strokeWidth={1.75} className="size-5" />
            Settings and account
          </button>
        )}
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Content
          side={compact ? 'bottom' : 'top'}
          align={compact ? 'end' : 'start'}
          sideOffset={8}
          collisionPadding={8}
          className="z-50 flex w-72 max-w-[calc(100vw-16px)] origin-(--radix-popover-content-transform-origin) flex-col gap-4 rounded-2xl border bg-popover p-4 text-sm text-popover-foreground shadow-overlay outline-none data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=closed]:zoom-out-95 data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=open]:zoom-in-95"
        >
          {compact && role && (
            <div className="sm:hidden">
              <Identity name={accountName(accountId)} roleLabel={getRole(role).label} />
            </div>
          )}
          <ThemeSwitch />
          <Button
            variant="secondary"
            onClick={() => {
              signOut()
              void navigate({ to: '/' })
            }}
          >
            <LogOut aria-hidden="true" strokeWidth={1.75} />
            Switch account
          </Button>
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  )
}

function PresenterControls({ layout }: { layout: 'rail' | 'bar' }) {
  const { showPhases, releaseView, setShowPhases, setReleaseView } = useSession()
  const advanceOneNight = useSimulation((s) => s.advanceOneNight)
  const [confirmingReset, setConfirmingReset] = useState(false)
  // Under the hood has its own clock, phase switch and reset with a confirm, so
  // the rail keeps only the release view there: one control for each job.
  const onUnderTheHood = useRouterState({
    select: (s) => s.location.pathname.startsWith('/under-the-hood'),
  })
  const rail = layout === 'rail'

  return (
    <div
      role="group"
      aria-label="Presenter controls"
      className={
        rail
          ? 'flex flex-col gap-2 rounded-xl border bg-muted p-3 text-sm'
          : 'mt-1 flex flex-wrap items-center gap-3 border-t pt-2 text-sm'
      }
    >
      {rail && <p className="font-medium">Presenter</p>}
      <select
        aria-label="Release view"
        value={releaseView}
        onChange={(e) => setReleaseView(e.target.value as 'full' | 'v1')}
        className="min-h-11 rounded-md border border-input bg-background px-2"
      >
        <option value="full">Full vision</option>
        <option value="v1">v1 pilot only</option>
      </select>
      {!onUnderTheHood && (
        <>
          <label className="inline-flex min-h-11 items-center gap-2">
            <input
              type="checkbox"
              className="size-5 accent-primary"
              checked={showPhases}
              onChange={(e) => setShowPhases(e.target.checked)}
            />
            Show phase labels
          </label>
          <Button variant="secondary" forward onClick={advanceOneNight}>
            Move forward one night
          </Button>
          {confirmingReset ? (
            <div
              role="group"
              aria-label="Confirm reset"
              className={rail ? 'flex flex-col gap-2' : 'flex flex-wrap items-center gap-2'}
            >
              <p>Go back to the first day? Everything done in the demo is cleared.</p>
              <div className="flex flex-wrap gap-2">
                <Button
                  variant="destructive"
                  onClick={() => {
                    resetDemo()
                    setConfirmingReset(false)
                  }}
                >
                  Reset demo
                </Button>
                <Button variant="quiet" onClick={() => setConfirmingReset(false)}>
                  Cancel
                </Button>
              </div>
            </div>
          ) : (
            <Button variant="quiet" onClick={() => setConfirmingReset(true)}>
              Reset demo
            </Button>
          )}
        </>
      )}
    </div>
  )
}
