import { useQuery, useQueryClient } from '@tanstack/react-query'
import { getRouteApi } from '@tanstack/react-router'
import { CircleCheck } from 'lucide-react'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import type { EventName } from '@/contracts/events'
import { on } from '@/engine/events'
import { fetchUnread } from '@/mocks/api'
import { Breadcrumb } from '@/ui/breadcrumb'
import { Button } from '@/ui/button'
import { ErrorState } from '@/ui/states'
import { RiskListFilters } from './RiskListFilters'
import { RiskWorklist } from './RiskWorklist'
import type { RankedRow } from './row-parts'
import { FILTER_LABEL, matchesFilter, rankRows, type RiskListFilter } from './rows'
import { CallCount, DecisionNote, EscalationBanners, formatDay } from './header-parts'
import { listSituation, loadRiskList, type RiskListData } from './load'
import { NoCalls, WorklistSkeleton } from './list-states'
import { FLAG_LIMIT } from './staff'
import { MissingPatientPanel, PatientPanel } from '../task/PatientPanel'
import { SavedConfirmation } from '../task/SavedConfirmation'
import type { SavedAction } from '../task/TaskActions'
import { savedText } from '../task/text'
import { useMediaQuery, WIDE_SCREEN } from '../task/use-media-query'
import type { RiskListRow } from './rows'

/**
 * Today's calls (J1-B1-a ranked list with top reasons, J1-B1-b filters).
 * Owner: Theo. Built from the revised v3 hero screen in Figma and its "Screen sizes" note.
 *
 * Waiting on:
 * - Call attempts in src/contracts: replace the stand-in CallStatus.
 * - Full patient view (J1-B1-c): wire "See all patients", and move "Left home PD"
 *   there, since today only a flagged patient's panel offers it.
 */

const route = getRouteApi('/clinic/risk-list')

const QUERY_KEY = 'clinic-risk-list'

/** Engine events that change who is on the list or where their call stands. */
const REFRESH_ON: EventName[] = [
  'sim.day.advanced',
  'flag.raised',
  'task.escalated',
  'task.closed',
  'prescription.changed',
  'patient.exited',
  'consent.withdrawn',
  // Shown in the patient panel.
  'carePartner.changed',
  // The "new message" mark on rows, and the panel's messages.
  'message.sent',
  'message.read',
  'contactPreference.changed',
  'demo.reset',
]

export function RiskList() {
  const { state: preview } = route.useSearch()
  const queryClient = useQueryClient()
  const query = useQuery({
    queryKey: [QUERY_KEY, preview],
    queryFn: () => loadRiskList(preview),
    // A preview shows its state straight away instead of retrying.
    retry: preview ? false : undefined,
  })
  // Unread care messages, for the mark on each row. Under the list's key so the
  // message events above refresh it. A failure just hides the marks.
  const unread = useQuery({ queryKey: [QUERY_KEY, 'unread'], queryFn: fetchUnread })

  useEffect(() => {
    const refresh = () => void queryClient.invalidateQueries({ queryKey: [QUERY_KEY] })
    const offs = REFRESH_ON.map((name) => on(name, refresh))
    return () => offs.forEach((off) => off())
  }, [queryClient])

  if (query.isPending) {
    return (
      <PageShell
        subtitle={<span className="inline-block h-4 w-72 max-w-full rounded-lg bg-secondary" />}
      >
        <WorklistSkeleton />
      </PageShell>
    )
  }
  if (query.isError) {
    return (
      <PageShell>
        <div className="mt-6">
          <ErrorState title="Today’s calls didn’t load" onRetry={() => void query.refetch()}>
            The simulated Fabric service didn’t answer. No patient records were changed. Try again
            in a moment.
          </ErrorState>
        </div>
      </PageShell>
    )
  }
  return <RiskListView data={query.data} unread={unread.data} />
}

/** The title and footnote, the same in every state so the page doesn't jump. */
function PageShell({
  subtitle,
  aside,
  patientName,
  children,
}: {
  subtitle?: ReactNode
  aside?: ReactNode
  /** The open patient, as the last breadcrumb. */
  patientName?: string
  children: ReactNode
}) {
  return (
    <section className="mx-auto max-w-344 px-4 py-6 md:px-8">
      <Breadcrumb
        className="mb-3"
        items={[
          { label: 'Clinic', to: '/clinic' },
          patientName
            ? { label: 'Today’s calls', to: '/clinic/risk-list', search: {} }
            : { label: 'Today’s calls' },
          ...(patientName ? [{ label: patientName }] : []),
        ]}
      />
      <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div>
          <h1 className="text-title font-semibold text-balance">Today’s calls</h1>
          {subtitle && <p className="mt-1 text-sm text-muted-foreground">{subtitle}</p>}
          {/* TODO: this moves to the shared top bar once Grace's v3 layout has it. */}
          <p className="mt-1 text-meta text-muted-foreground">
            Updated 6:00 am from Sharesource (simulated)
          </p>
        </div>
        {aside}
      </div>
      {children}
      <DecisionNote />
    </section>
  )
}

function RiskListView({
  data,
  unread,
}: {
  data: RiskListData
  /** Unread care messages by patient id. */
  unread?: Record<string, number>
}) {
  const { today, notFlagged } = data
  const { filter = 'all', patient } = route.useSearch()
  const navigate = route.useNavigate()
  const wide = useMediaQuery(WIDE_SCREEN)
  const setFilter = (next: RiskListFilter) =>
    void navigate({
      search: (prev) => ({ ...prev, filter: next === 'all' ? undefined : next }),
      replace: true,
    })
  const rows = rankRows(data.rows, today)
  const counts: Record<RiskListFilter, number> = {
    all: rows.length,
    new: rows.filter((row) => matchesFilter(row, 'new', today)).length,
    overdue: rows.filter((row) => matchesFilter(row, 'overdue', today)).length,
  }
  // Keep each patient's overall rank, so "#" means the same thing under every filter.
  const shown: RankedRow[] = rows
    .map((row, i) => ({ row, rank: i + 1 }))
    .filter(({ row }) => matchesFilter(row, filter, today))
  const emptyMessage = `No flagged patients match “${FILTER_LABEL[filter]}” today`
  const situation = listSituation(data)
  // On wide screens the top patient's panel is open on arrival, as in v3.
  const selectedId = patient ?? (wide ? rows[0]?.patient.id : undefined)
  const selectedRow = rows.find((row) => row.patient.id === selectedId)
  const closePanel = () =>
    void navigate({ search: (prev) => ({ ...prev, patient: undefined }), replace: true })

  const [saved, setSaved] = useState<string | null>(null)
  const confirmation = useRef<HTMLDivElement>(null)
  const onSaved = (action: SavedAction, row: RiskListRow) => {
    setSaved(savedText(action, row.patient.name))
    // A dismissed or exited patient leaves the list, and on a phone the list is where the
    // nurse goes next. On a wide screen a logged call stays open, showing "Done, contacted today".
    if (action !== 'logged' || !wide) closePanel()
  }
  useEffect(() => {
    if (!saved) return
    // After the panel's own focus handling, which runs a frame after it closes.
    const id = window.setTimeout(() => confirmation.current?.focus(), 50)
    return () => window.clearTimeout(id)
  }, [saved])

  return (
    <PageShell
      subtitle={`${formatDay(today)}. Ranked by risk, then by days left on the 5-day clock`}
      aside={situation === 'flagged' && <CallCount rows={rows} flagLimit={FLAG_LIMIT} />}
      patientName={patient ? selectedRow?.patient.name : undefined}
    >
      {/* Always on the page, so a screen reader hears it when the first flags arrive. */}
      <p className="sr-only" aria-live="polite">
        {situation === 'flagged'
          ? `Showing ${shown.length} of ${rows.length} flagged patients`
          : ''}
      </p>
      {situation === 'flagged' ? (
        <>
          <EscalationBanners rows={rows} />
          <SavedConfirmation ref={confirmation} message={saved} />

          {/* From 1280px up the patient panel sits to the right of the list (revised v3). */}
          <div className="mt-6 grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_32rem]">
            <div className="overflow-hidden rounded-xl border bg-card">
              <div className="px-2 pt-3">
                <RiskListFilters value={filter} counts={counts} onChange={setFilter} />
              </div>
              <RiskWorklist
                shown={shown}
                today={today}
                emptyMessage={emptyMessage}
                selectedId={selectedRow?.patient.id}
                unread={unread}
              />

              <div className="flex flex-col gap-x-8 gap-y-2 border-t px-4 py-2 text-sm sm:flex-row sm:items-center sm:justify-between">
                <p className="flex items-start gap-2 pt-2 sm:pt-0">
                  <CircleCheck
                    aria-hidden="true"
                    strokeWidth={1.75}
                    className="mt-0.5 size-4 shrink-0 text-risk-ok"
                  />
                  {notFlagged} {notFlagged === 1 ? 'patient' : 'patients'} on track, not flagged
                  today
                </p>
                {/* TODO(J1-B1-c): make this a link to the full patient list once it exists. */}
                <Button variant="quiet" className="self-start sm:self-auto">
                  See all patients
                </Button>
              </div>
            </div>
            {selectedRow ? (
              <PatientPanel
                row={selectedRow}
                today={today}
                wide={wide}
                onClose={closePanel}
                onSaved={onSaved}
              />
            ) : (
              selectedId && <MissingPatientPanel wide={wide} onClose={closePanel} />
            )}
          </div>
        </>
      ) : (
        <NoCalls situation={situation} caseload={data.caseload} />
      )}
    </PageShell>
  )
}
