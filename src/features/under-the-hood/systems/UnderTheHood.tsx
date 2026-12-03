import { useEffect, useId, useMemo, useRef, useState } from 'react'
import { Link } from '@tanstack/react-router'
import { useQuery } from '@tanstack/react-query'
import { CornerDownLeft } from 'lucide-react'
import { useSession } from '@/app/session'
import { emit } from '@/engine/events'
import { runScenario, SCENARIOS, type Scenario } from '@/engine/scenarios'
import { useSimulation } from '@/engine/simulation'
import { useEngine } from '@/engine/store'
import { cn } from '@/lib/utils'
import type { PreviewState } from '@/mocks/api'
import { VantiveChevrons, VantiveV } from '@/ui/brand'
import { Button } from '@/ui/button'
import { PhaseTag } from '@/ui/phase-tag'
import { EmptyState, ErrorState, LoadingState } from '@/ui/states'
import { fetchDirectory, type Directory } from './api'
import {
  COLUMNS,
  content,
  formatDay,
  NIGHT_PATH,
  SYSTEMS,
  type SystemDef,
  type SystemKey,
} from './content'
import { buildSteps, capture, summary, useTrace, type Step } from './trace'

/**
 * UNDER THE HOOD (owner: Davin, issue #40)
 *
 * The presenter's view: demo controls on top, one box per simulated system,
 * and the steps of the last night in plain words. After each run the boxes
 * light up one after another; with reduced motion they all show at once.
 * Built from the Figma screen "Under the hood" (Grace's comment on #21).
 */

/** How long each system stays "working now" while a run plays back. */
const STEP_MS = 700

const DEFAULT_SYSTEM: SystemDef =
  SYSTEMS.find((s) => s.key === NIGHT_PATH[0]) ?? (SYSTEMS[0] as SystemDef)

const clockNow = () => {
  const { day, date } = useSimulation.getState()
  return { day, date }
}

function usePrefersReducedMotion(): boolean {
  const query = '(prefers-reduced-motion: reduce)'
  const [reduced, setReduced] = useState(() => window.matchMedia(query).matches)
  useEffect(() => {
    const media = window.matchMedia(query)
    const update = () => setReduced(media.matches)
    media.addEventListener('change', update)
    return () => media.removeEventListener('change', update)
  }, [])
  return reduced
}

/**
 * Index of the step playing now. Equals `count` once playback is done.
 * Plays only for a run started on this screen (`startedHere`), so coming back
 * to the page shows the last run at rest.
 */
function usePlayback(
  runId: number | undefined,
  count: number,
  reduced: boolean,
  startedHere: React.RefObject<number | undefined>,
): number {
  const [state, setState] = useState({ runId, index: count })

  // A new run: start from step 1 (adjusting state while rendering, as React suggests).
  if (runId !== state.runId) {
    const play = runId !== undefined && runId === startedHere.current && !reduced
    setState({ runId, index: play ? 0 : count })
  }

  useEffect(() => {
    if (state.index >= count) return
    const timer = window.setTimeout(() => setState((s) => ({ ...s, index: s.index + 1 })), STEP_MS)
    return () => window.clearTimeout(timer)
  }, [state.index, count])

  return reduced ? count : Math.min(state.index, count)
}

export function UnderTheHood({ selected, preview }: { selected?: string; preview?: PreviewState }) {
  const day = useSimulation((s) => s.day)
  const date = useSimulation((s) => s.date)
  const lastRun = useTrace((s) => s.lastRun)
  const flags = useEngine((s) => s.flags)
  const scores = useEngine((s) => s.scores)
  const reduced = usePrefersReducedMotion()
  const [announcement, setAnnouncement] = useState('')
  const aboutRef = useRef<HTMLElement>(null)
  const startedHere = useRef<number | undefined>(undefined)

  const query = useQuery({
    queryKey: ['under-the-hood-directory', preview],
    queryFn: () => fetchDirectory(preview),
    // A forced error shows at once; a real outage gets one retry.
    retry: preview === 'error' ? false : 1,
  })
  const directory = query.data

  const steps = useMemo(
    () => (lastRun && directory ? buildSteps(lastRun, directory, { flags, scores }) : []),
    [lastRun, directory, flags, scores],
  )
  const playing = usePlayback(lastRun?.id, steps.length, reduced, startedHere)
  const isPlaying = playing < steps.length

  // Step number shown on each system box: from the last run, or the usual path.
  const numbers = useMemo(() => {
    const map = new Map<SystemKey, number>()
    const order = steps.length > 0 ? steps.map((s) => s.system) : NIGHT_PATH
    order.forEach((key, i) => {
      if (!map.has(key)) map.set(key, i + 1)
    })
    return map
  }, [steps])

  const inRun = new Set(steps.map((s) => s.system))
  const active = isPlaying ? steps[playing]?.system : undefined
  const reached = new Set(steps.slice(0, isPlaying ? playing : steps.length).map((s) => s.system))
  const selectedSystem =
    SYSTEMS.find((s) => s.key === selected) ??
    SYSTEMS.find((s) => s.key === steps[0]?.system) ??
    DEFAULT_SYSTEM

  const record = (action: () => void, scenario?: Scenario) => {
    startedHere.current = useTrace.getState().runCount + 1
    capture(
      () => (scenario ? runScenario(scenario.id) : (action(), undefined)),
      clockNow,
      (result) => (scenario && result ? { id: scenario.id, label: scenario.label, result } : null),
    )
    const run = useTrace.getState().lastRun
    if (run) setAnnouncement(summary(run))
  }

  const onChooseSystem = () => {
    // On narrow screens the About panel sits below the map: bring it into view.
    if (!window.matchMedia('(min-width: 80rem)').matches) {
      window.requestAnimationFrame(() =>
        aboutRef.current?.scrollIntoView({
          block: 'nearest',
          behavior: reduced ? 'auto' : 'smooth',
        }),
      )
    }
  }

  return (
    <div className="mx-auto flex w-full max-w-[1376px] flex-col gap-6 px-4 py-6 sm:px-8 sm:py-8">
      <p className="sr-only" aria-live="polite">
        {announcement}
      </p>

      <header className="flex flex-col gap-6 border-b border-border pb-6 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex min-w-0 flex-col gap-1">
          <div className="flex items-center gap-3">
            <VantiveV className="h-[25px] w-8 shrink-0 text-primary" />
            <h1 className="text-title font-semibold text-balance text-foreground">
              {content.title}
            </h1>
          </div>
          <p className="text-base text-muted-foreground">{content.intro}</p>
        </div>

        <div
          role="group"
          aria-label={content.controlsLabel}
          className="flex flex-wrap items-center gap-x-4 gap-y-3"
        >
          <div className="mr-2 flex min-w-[9rem] flex-col">
            <span className="text-meta text-muted-foreground">{content.clockLabel}</span>
            <span className="text-base font-medium text-foreground tabular-nums">
              {formatDay(date)}, day {day}
            </span>
          </div>
          <Button forward onClick={() => record(() => useSimulation.getState().advanceOneNight())}>
            {content.moveForward}
          </Button>
          <ScenarioMenu onRun={(scenario) => record(() => {}, scenario)} />
          <ResetControl
            onReset={() => {
              emit('demo.reset', {})
              setAnnouncement('The demo is back at the first day.')
            }}
          />
          <PhaseSwitch />
        </div>
      </header>

      {query.isPending ? (
        <LoadingState>
          <span className="sr-only">{content.loadingLabel}</span>
          <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_400px]">
            <div className="h-[36rem] rounded-xl bg-muted" />
            <div className="hidden h-[36rem] rounded-xl bg-muted xl:block" />
          </div>
        </LoadingState>
      ) : query.isError ? (
        <ErrorState title={content.errorTitle} onRetry={() => void query.refetch()}>
          {content.errorBody}
        </ErrorState>
      ) : !directory || directory.patients.length === 0 ? (
        <EmptyState title={content.emptyTitle}>{content.emptyBody}</EmptyState>
      ) : (
        <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_400px]">
          <SystemsMap
            directory={directory}
            numbers={numbers}
            inRun={inRun}
            reached={reached}
            active={active}
            playing={isPlaying}
            selected={selected ? selectedSystem.key : undefined}
            onChoose={onChooseSystem}
          />
          <StepsPanel
            steps={steps}
            playing={playing}
            summaryText={lastRun ? summary(lastRun) : null}
            selected={selectedSystem}
            directory={directory}
            aboutRef={aboutRef}
          />
        </div>
      )}
    </div>
  )
}

// ---- Controls ----

function ScenarioMenu({ onRun }: { onRun: (scenario: Scenario) => void }) {
  const [open, setOpen] = useState(false)
  const menuId = useId()
  const triggerRef = useRef<HTMLButtonElement>(null)
  const wrapRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false)
        triggerRef.current?.focus()
      }
    }
    const onPointer = (e: PointerEvent) => {
      if (!wrapRef.current?.contains(e.target as Node)) setOpen(false)
    }
    document.addEventListener('keydown', onKey)
    document.addEventListener('pointerdown', onPointer)
    return () => {
      document.removeEventListener('keydown', onKey)
      document.removeEventListener('pointerdown', onPointer)
    }
  }, [open])

  return (
    <div ref={wrapRef} className="relative">
      <Button
        ref={triggerRef}
        variant="secondary"
        aria-expanded={open}
        aria-controls={menuId}
        onClick={() => setOpen((v) => !v)}
      >
        {content.runScenario}
      </Button>
      {open && (
        <div
          id={menuId}
          role="group"
          aria-label={content.scenarioMenuLabel}
          className="absolute top-full left-0 z-20 mt-2 flex w-[min(22rem,calc(100vw-2rem))] flex-col gap-1 rounded-xl border border-border bg-popover p-2 text-popover-foreground shadow-overlay lg:right-0 lg:left-auto"
        >
          {SCENARIOS.map((scenario, i) => (
            <button
              key={scenario.id}
              type="button"
              autoFocus={i === 0}
              className="flex min-h-11 flex-col items-start gap-0.5 rounded-lg px-3 py-2 text-left transition-colors duration-160 ease-brand outline-none hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring"
              onClick={() => {
                setOpen(false)
                triggerRef.current?.focus()
                onRun(scenario)
              }}
            >
              <span className="text-sm font-semibold text-foreground">{scenario.label}</span>
              <span className="text-meta text-muted-foreground">{scenario.description}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  )
}

function ResetControl({ onReset }: { onReset: () => void }) {
  const [asking, setAsking] = useState(false)
  const resetRef = useRef<HTMLButtonElement>(null)
  const confirmRef = useRef<HTMLButtonElement>(null)
  useEffect(() => {
    if (asking) confirmRef.current?.focus()
  }, [asking])

  if (!asking) {
    return (
      <Button ref={resetRef} variant="quiet" onClick={() => setAsking(true)}>
        {content.reset}
      </Button>
    )
  }
  return (
    <div role="group" aria-label={content.reset} className="flex flex-wrap items-center gap-2">
      <span className="text-sm text-foreground">{content.resetQuestion}</span>
      <Button
        ref={confirmRef}
        variant="destructive"
        onClick={() => {
          setAsking(false)
          onReset()
        }}
      >
        {content.resetConfirm}
      </Button>
      <Button variant="quiet" onClick={() => setAsking(false)}>
        {content.cancel}
      </Button>
    </div>
  )
}

function PhaseSwitch() {
  const showPhases = useSession((s) => s.showPhases)
  const setShowPhases = useSession((s) => s.setShowPhases)
  const labelId = useId()
  return (
    <button
      type="button"
      role="switch"
      aria-checked={showPhases}
      aria-labelledby={labelId}
      onClick={() => setShowPhases(!showPhases)}
      className="group inline-flex min-h-11 items-center gap-3 rounded-lg px-1 outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
    >
      <span
        aria-hidden="true"
        className={cn(
          'relative inline-flex h-7 w-12 shrink-0 items-center rounded-full border-2 transition-colors duration-160 ease-brand',
          showPhases ? 'border-primary bg-primary' : 'border-input bg-background',
        )}
      >
        <span
          className={cn(
            'size-5 rounded-full transition-transform duration-160 ease-brand motion-reduce:transition-none',
            showPhases
              ? 'translate-x-[22px] bg-primary-foreground'
              : 'translate-x-0.5 bg-muted-foreground',
          )}
        />
      </span>
      <span id={labelId} className="text-sm text-foreground">
        {content.phaseLabels}
      </span>
    </button>
  )
}

// ---- Systems map ----

function personName(system: SystemDef, directory: Directory): string {
  if (system.name) return system.name
  if (system.person === 'patient') {
    // The first demo patient is the hero persona, with a named care partner.
    const patient = directory.patients[0]
    if (!patient) return 'Patient'
    return patient.carePartnerName ? `${patient.name} and ${patient.carePartnerName}` : patient.name
  }
  const member = directory.staff.find((s) => s.role === system.person)
  const title = {
    'pd-nurse': 'PD nurse',
    'clinic-manager': 'clinic manager',
    'vantive-supply-travel': 'Vantive specialist',
  }[system.person ?? 'pd-nurse']
  return member ? `${member.name}, ${title}` : title
}

function SystemsMap({
  directory,
  numbers,
  inRun,
  reached,
  active,
  playing,
  selected,
  onChoose,
}: {
  directory: Directory
  numbers: Map<SystemKey, number>
  inRun: Set<SystemKey>
  reached: Set<SystemKey>
  active: SystemKey | undefined
  playing: boolean
  /** Only set once the presenter has chosen a system. */
  selected: SystemKey | undefined
  onChoose: () => void
}) {
  return (
    <section
      aria-labelledby="map-title"
      className="@container flex flex-col gap-6 rounded-xl border border-border bg-card p-4 sm:p-6 lg:p-8"
    >
      <div className="flex flex-col gap-1">
        <h2 id="map-title" className="text-section font-semibold text-balance text-foreground">
          {content.mapTitle}
        </h2>
        <p className="max-w-[65ch] text-sm text-muted-foreground">{content.mapIntro}</p>
      </div>

      <div className="grid gap-6 @md:grid-cols-2 @3xl:grid-cols-4">
        {COLUMNS.map((column, ci) => (
          <div key={column.key} className="flex min-w-0 flex-col gap-3">
            <h3 className="text-sm font-medium text-muted-foreground">{column.title}</h3>
            <ul className="flex flex-col gap-3">
              {SYSTEMS.filter((s) => s.column === column.key).map((system, si) => (
                <li key={system.key} className="relative">
                  <SystemBox
                    system={system}
                    name={personName(system, directory)}
                    number={numbers.get(system.key)}
                    state={
                      system.key === active
                        ? 'active'
                        : reached.has(system.key) || (!playing && inRun.has(system.key))
                          ? 'reached'
                          : 'idle'
                    }
                    selected={system.key === selected}
                    onChoose={onChoose}
                  />
                  {si === 0 && ci < COLUMNS.length - 1 && (
                    <VantiveChevrons className="absolute top-5 -right-[23px] hidden h-2 w-[22px] text-primary @3xl:block" />
                  )}
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>

      <div className="flex gap-3 border-t border-border pt-6">
        <CornerDownLeft
          aria-hidden="true"
          className="mt-0.5 size-5 shrink-0 text-muted-foreground"
          strokeWidth={1.75}
        />
        <div className="flex flex-col gap-1">
          <p className="text-base text-foreground">{content.feedbackTitle}</p>
          <p className="text-sm text-muted-foreground">{content.feedbackBody}</p>
        </div>
      </div>
    </section>
  )
}

function SystemBox({
  system,
  name,
  number,
  state,
  selected,
  onChoose,
}: {
  system: SystemDef
  name: string
  number: number | undefined
  state: 'active' | 'reached' | 'idle'
  selected: boolean
  onChoose: () => void
}) {
  const later = system.phase !== 'v1'
  return (
    <Link
      from="/under-the-hood"
      to="/under-the-hood"
      search={(prev) => ({ ...prev, system: system.key })}
      replace
      resetScroll={false}
      onClick={onChoose}
      aria-current={selected ? 'true' : undefined}
      className={cn(
        'flex min-h-11 gap-3 rounded-xl p-3 outline-none transition-[background-color,border-color] duration-200 ease-brand focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-card',
        later ? 'border border-dashed border-input' : 'border border-border',
        state !== 'idle' && 'border-2 border-solid border-primary p-[11px]',
        state === 'active' && 'bg-accent',
        selected ? 'bg-selected text-selected-foreground' : 'hover:bg-accent',
      )}
    >
      {number !== undefined && !later && (
        <span
          aria-label={`Step ${number}`}
          className={cn(
            'inline-flex size-6 shrink-0 items-center justify-center rounded-full text-meta font-semibold tabular-nums',
            state === 'idle'
              ? 'border border-input text-muted-foreground'
              : 'bg-primary text-primary-foreground',
          )}
        >
          {number}
        </span>
      )}
      <span className="flex min-w-0 flex-col gap-0.5">
        <span className="text-sm font-medium break-words text-foreground">{name}</span>
        <span className="text-meta text-muted-foreground">{system.role}</span>
        {state === 'active' && (
          <span className="text-meta font-semibold text-primary">{content.workingNow}</span>
        )}
        <span className="mt-1 empty:hidden">
          <PhaseTag phase={system.phase} />
        </span>
      </span>
    </Link>
  )
}

// ---- Steps and about ----

function StepsPanel({
  steps,
  playing,
  summaryText,
  selected,
  directory,
  aboutRef,
}: {
  steps: Step[]
  playing: number
  summaryText: string | null
  selected: SystemDef
  directory: Directory
  aboutRef: React.RefObject<HTMLElement | null>
}) {
  return (
    <aside className="order-first flex flex-col gap-6 xl:order-none rounded-xl border border-border bg-card p-4 sm:p-6 lg:p-8">
      <section aria-labelledby="steps-title" className="flex flex-col gap-4">
        <div className="flex flex-col gap-1">
          <h2 id="steps-title" className="text-section font-semibold text-foreground">
            {content.stepsTitle}
          </h2>
          {summaryText ? (
            <p className="text-sm text-muted-foreground">{summaryText}</p>
          ) : (
            <>
              <p className="text-sm font-medium text-foreground">{content.stepsEmptyTitle}</p>
              <p className="text-sm text-muted-foreground">{content.stepsEmptyBody}</p>
            </>
          )}
        </div>

        {summaryText !== null && steps.length > 0 && (
          <ol className="flex flex-col gap-1">
            {steps.map((step, i) => (
              <li
                key={`${step.system}-${i}`}
                aria-current={i === playing ? 'step' : undefined}
                className={cn(
                  'flex gap-3 rounded-lg p-2 transition-colors duration-200 ease-brand',
                  i === playing && 'bg-accent',
                )}
              >
                <span
                  aria-hidden="true"
                  className={cn(
                    'inline-flex size-6 shrink-0 items-center justify-center rounded-full text-meta font-semibold tabular-nums',
                    i <= playing
                      ? 'bg-primary text-primary-foreground'
                      : 'border border-input text-muted-foreground',
                  )}
                >
                  {i + 1}
                </span>
                <div className="flex min-w-0 flex-col gap-1">
                  <p className="text-base text-foreground">
                    <span className="sr-only">Step {i + 1}: </span>
                    {step.text}
                  </p>
                  <code className="font-mono text-meta break-words text-muted-foreground">
                    {step.events}
                  </code>
                </div>
              </li>
            ))}
          </ol>
        )}
      </section>

      <section
        ref={aboutRef}
        aria-labelledby="about-title"
        className="flex scroll-mt-24 flex-col gap-2 border-t border-border pt-6"
      >
        <h2 id="about-title" className="text-sm font-semibold text-foreground">
          {content.aboutPrefix} {personName(selected, directory)}
        </h2>
        <p className="text-sm text-muted-foreground">{selected.about}</p>
        <p className="text-sm font-medium text-primary">{content.chooseSystem}</p>
      </section>
    </aside>
  )
}
