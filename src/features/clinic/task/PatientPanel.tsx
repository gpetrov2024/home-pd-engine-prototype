import { useQuery } from '@tanstack/react-query'
import { Dialog } from 'radix-ui'
import { UsersRound, X } from 'lucide-react'
import type { ReactNode } from 'react'
import type { IsoDate } from '@/contracts/domain'
import { fetchPatientDetail, type PatientDetail } from '@/mocks/api'
import { Button } from '@/ui/button'
import { patientTransitionName } from '@/ui/motion-utils'
import { FiveDayClock } from '@/ui/five-day-clock'
import { RiskBadge } from '@/ui/risk-badge'
import { ErrorState, LoadingState } from '@/ui/states'
import { ClinicThread } from '../messages/ClinicThread'
import { formatDay } from '../risk-list/header-parts'
import { patientLinkId } from '../risk-list/row-parts'
import { daysBetween, isNewPatient, patientContext, type RiskListRow } from '../risk-list/rows'
import { ExitSection } from './ExitSection'
import { TaskActions, type SavedAction } from './TaskActions'
import { TrendCharts } from './TrendCharts'
import { carePartnerLabel } from './text'

/**
 * The patient's task (J1-B2-a, #33), from the revised v3 hero screen.
 * Owner: Theo.
 */
export function PatientPanel({
  row,
  today,
  wide,
  onClose,
  onSaved,
}: {
  row: RiskListRow
  today: IsoDate
  wide: boolean
  onClose: () => void
  /** Called after a call is logged, the flag is dismissed or an exit is recorded. */
  onSaved: (action: SavedAction, row: RiskListRow) => void
}) {
  const titleId = `patient-panel-${row.patient.id}`
  return (
    <PanelFrame
      wide={wide}
      titleId={titleId}
      focusBackId={patientLinkId(row.patient.id)}
      onClose={onClose}
    >
      <PanelBody
        row={row}
        today={today}
        titleId={titleId}
        inDialog={!wide}
        onSaved={(action) => onSaved(action, row)}
      />
    </PanelFrame>
  )
}

/**
 * When ?patient= names someone who isn't on today's list: an old link, a
 * typo, or a patient whose task closed. Says so and offers a way back.
 */
export function MissingPatientPanel({ wide, onClose }: { wide: boolean; onClose: () => void }) {
  const titleId = 'patient-panel-missing'
  return (
    <PanelFrame wide={wide} titleId={titleId} onClose={onClose}>
      <PanelTitle id={titleId} inDialog={!wide}>
        Not on today’s calls
      </PanelTitle>
      <p className="mt-2 text-sm text-muted-foreground">
        This patient has no open task today. Their call may already be logged, or the link may be
        out of date.
      </p>
      <Button variant="secondary" className="mt-4" onClick={onClose}>
        {wide ? 'Show the top patient' : 'Back to today’s calls'}
      </Button>
    </PanelFrame>
  )
}

/**
 * From 1280px up the panel sits beside the list. Below that it slides in over
 * the list, and Esc, the close button or a tap outside closes it.
 */
function PanelFrame({
  wide,
  titleId,
  focusBackId,
  onClose,
  children,
}: {
  wide: boolean
  titleId: string
  /** Where focus goes when the sliding panel closes. */
  focusBackId?: string
  onClose: () => void
  children: ReactNode
}) {
  if (wide) {
    return (
      <aside
        aria-labelledby={titleId}
        className="sticky top-14 self-start rounded-xl border bg-card p-6"
      >
        {children}
      </aside>
    )
  }
  return (
    <Dialog.Root open onOpenChange={(open) => !open && onClose()}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-40 bg-chrome/60" />
        <Dialog.Content
          aria-describedby={undefined}
          // Back to the patient's name, so keyboard users keep their place in the list.
          onCloseAutoFocus={(e) => {
            if (!focusBackId) return
            e.preventDefault()
            // Wait a frame, since the list redraws when the URL drops ?patient.
            requestAnimationFrame(() => document.getElementById(focusBackId)?.focus())
          }}
          className="fixed inset-y-0 right-0 z-50 w-full max-w-lg overflow-y-auto bg-popover p-6 pt-4 text-foreground shadow-overlay"
        >
          <div className="mb-2 flex justify-end">
            <Dialog.Close asChild>
              <Button variant="quiet" size="icon" aria-label="Close patient panel">
                <X aria-hidden="true" strokeWidth={1.75} className="size-5" />
              </Button>
            </Dialog.Close>
          </div>
          {children}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}

function PanelBody({
  row,
  today,
  titleId,
  inDialog,
  onSaved,
}: {
  row: RiskListRow
  today: IsoDate
  titleId: string
  inDialog: boolean
  onSaved: (action: SavedAction) => void
}) {
  const detail = useQuery({
    // Under the risk list's key, so the list's refresh on engine events refreshes this too.
    queryKey: ['clinic-risk-list', 'patient', row.patient.id],
    queryFn: () => fetchPatientDetail(row.patient.id),
  })
  return (
    // Stage the focus: while a form is open in the panel, the evidence and contact
    // sections step back so the form leads. Pointing at or tabbing into them brings them back.
    <div className="[&:has([data-focus-stage])_[data-stage-dim]]:opacity-85">
      <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-2">
        <PanelTitle id={titleId} inDialog={inDialog} patientId={row.patient.id}>
          {row.patient.name}
        </PanelTitle>
        <RiskBadge level={row.score.level} />
      </div>
      <p className="mt-1 text-sm text-muted-foreground">{panelContext(row, today)}</p>
      {row.call.state === 'done' ? (
        <p className="mt-2 text-sm font-medium">
          {row.call.saving ? 'Done, saving…' : 'Done, contacted today'}
        </p>
      ) : (
        <div className="mt-2">
          <FiveDayClock createdOn={row.task.createdOn} now={new Date(`${today}T12:00:00`)} />
        </div>
      )}

      {detail.isPending && (
        <div className="mt-6">
          <PanelSkeleton />
        </div>
      )}
      {detail.isError && (
        <div className="mt-6">
          <ErrorState
            title="This patient’s details didn’t load"
            onRetry={() => void detail.refetch()}
          >
            Nothing was changed. The list still shows why they were flagged.
          </ErrorState>
        </div>
      )}
      {/* Evidence, then the suggestion and its actions, then how to reach them: the
          nurse reads why, decides, and acts without scrolling past the message thread. */}
      {detail.data && <PanelEvidence row={row} detail={detail.data} />}

      <SuggestedNextStep text={row.task.suggestedNextStep.text}>
        {/* Once today's call is logged the task is closed, so there's nothing left to do. */}
        {/* While an optimistic save is in flight the form stays, so an error can show in it. */}
        {(row.call.state !== 'done' || row.call.saving) && (
          <TaskActions key={row.task.id} row={row} onSaved={onSaved} />
        )}
      </SuggestedNextStep>

      {detail.data && <PanelContact row={row} detail={detail.data} />}
      {detail.data && (
        // J2-X-a: quiet and last, since it's rare and can't be undone from here.
        // TODO(J1-B1-c): for now this is only reachable for a flagged patient on Today's
        // calls. Move it to the full patient list once that exists, so any patient can exit.
        <ExitSection
          patientId={row.patient.id}
          name={row.patient.name}
          exit={detail.data.exit}
          onSaved={() => onSaved('exited')}
        />
      )}
      <p className="mt-6 text-meta text-muted-foreground">
        The engine suggests. You and the nephrologist decide.
      </p>
    </div>
  )
}

/** Why they were flagged, with the trend charts that back it right under it. */
function PanelEvidence({ row, detail }: { row: RiskListRow; detail: PatientDetail }) {
  // The reasons as they were when the flag was raised, so they don't change under the
  // nurse. The row on Today's calls uses the same ones.
  const flag = detail.row.flag ?? detail.flags.at(-1)
  const reasons = (flag?.reasons ?? row.score.reasons).slice(0, 3)
  const resetOn = detail.row.baselineResetOn
  return (
    <>
      <PanelSection
        title="Why they were flagged"
        meta={flag ? `Flagged ${formatDay(flag.raisedOn)}` : undefined}
      >
        {reasons.length > 0 ? (
          <ul className="list-disc space-y-1 pl-5 text-sm">
            {reasons.map((reason) => (
              <li key={reason.code}>{reason.detail ?? reason.label}</li>
            ))}
          </ul>
        ) : (
          <p className="text-sm text-muted-foreground">No reasons recorded</p>
        )}
        {resetOn && (
          // J1-X-b: the baseline moved with the prescription.
          <p className="mt-3 text-meta text-muted-foreground">
            Baseline reset after the prescription change on {formatDay(resetOn)}. Nights since then
            are compared with each other, not with the old prescription.
          </p>
        )}
      </PanelSection>

      <PanelSection title={detail.nights.length >= 28 ? 'Last 4 weeks' : 'Nights so far'}>
        <TrendCharts
          nights={detail.nights}
          prescription={detail.prescriptions.current}
          baselineFrom={detail.row.score?.baselineFrom ?? row.score.baselineFrom}
          // The nights up to the flag, so the charts match the reasons above them.
          asOf={flag?.raisedOn ?? detail.row.score?.date ?? detail.clock.date}
          flagged={flag !== undefined}
        />
      </PanelSection>
    </>
  )
}

/** Who to reach and the message thread, after the decision. */
function PanelContact({ row, detail }: { row: RiskListRow; detail: PatientDetail }) {
  const { carePartner } = detail.row.patient
  return (
    <>
      <PanelSection title="Contact">
        {carePartner ? (
          <p className="flex items-start gap-2 text-sm">
            <UsersRound aria-hidden="true" strokeWidth={1.75} className="mt-0.5 size-4 shrink-0" />
            <span>
              {carePartnerLabel(carePartner)}
              <span className="block text-meta text-muted-foreground">Care partner</span>
            </span>
          </p>
        ) : (
          <p className="text-sm text-muted-foreground">No care partner on file</p>
        )}
      </PanelSection>

      <PanelSection title="Messages">
        {/* For patients who can't take a call. Opening the panel marks their messages read. */}
        <ClinicThread
          patientId={row.patient.id}
          latest={3}
          headingLevel={null}
          onTask={row.call.state !== 'done'}
        />
      </PanelSection>
    </>
  )
}

/** Grey blocks in the shape of the contact, reasons and 4-week trend sections. */
function PanelSkeleton() {
  return (
    <LoadingState>
      {[2, 3].map((lines, i) => (
        <div key={i} className="flex flex-col gap-2 border-t pt-6 pb-2">
          <div className="h-5 w-32 rounded-lg bg-secondary" />
          {Array.from({ length: lines }, (_, j) => (
            <div key={j} className="h-4 w-3/4 rounded-lg bg-secondary" />
          ))}
        </div>
      ))}
      <div className="flex flex-col gap-2 border-t pt-6">
        <div className="h-5 w-32 rounded-lg bg-secondary" />
        {/* The two trend charts. */}
        {[0, 1].map((i) => (
          <div key={i} className="mt-4 flex flex-col gap-2">
            <div className="h-4 w-48 rounded-lg bg-secondary" />
            <div className="h-36 w-full rounded-lg bg-secondary" />
            <div className="h-4 w-3/4 rounded-lg bg-secondary" />
          </div>
        ))}
      </div>
    </LoadingState>
  )
}

function PanelSection({
  title,
  meta,
  children,
}: {
  title: string
  meta?: string
  children: ReactNode
}) {
  return (
    <section
      data-stage-dim
      className="mt-6 border-t pt-6 transition-opacity duration-320 ease-brand focus-within:opacity-100! hover:opacity-100!"
    >
      <div className="mb-3 flex flex-wrap items-baseline justify-between gap-x-4">
        <h3 className="text-card-title font-semibold">{title}</h3>
        {meta && <p className="text-meta text-muted-foreground">{meta}</p>}
      </div>
      {children}
    </section>
  )
}

/** Right after the evidence, with the actions inside it. Worded as a suggestion. */
function SuggestedNextStep({ text, children }: { text: string; children?: ReactNode }) {
  return (
    <section aria-labelledby="suggested-next-step" className="mt-6 rounded-xl bg-secondary p-5">
      <h3 id="suggested-next-step" className="text-card-title font-semibold">
        Suggested next step
      </h3>
      <p className="mt-2">{text}</p>
      {children}
    </section>
  )
}

const THERAPY: Record<RiskListRow['patient']['therapy'], string> = {
  APD: 'APD on a cycler overnight',
}

/** "New to home PD, day 19 of 90. APD on a cycler overnight.", from the patient's record. */
function panelContext(row: RiskListRow, today: IsoDate): string {
  const days = daysBetween(row.patient.pdStartDate, today)
  const start = isNewPatient(row, today)
    ? `New to home PD, day ${days} of 90`
    : `${patientContext(row, today)}`
  return `${start}. ${THERAPY[row.patient.therapy]}.`
}

/** A heading in the side panel, and the dialog's title when the panel slides in. */
function PanelTitle({
  id,
  inDialog,
  patientId,
  children,
}: {
  id: string
  inDialog: boolean
  /** Shares a view-transition-name with the same name on the clinic home, so it morphs here. */
  patientId?: string
  children: ReactNode
}) {
  // In the dialog, Radix gives the title its own id and labels the dialog with it.
  const heading = (
    <h2
      {...(inDialog ? {} : { id })}
      style={patientId ? { viewTransitionName: patientTransitionName(patientId) } : undefined}
      className="w-fit text-title font-semibold break-words text-balance"
    >
      {children}
    </h2>
  )
  return inDialog ? <Dialog.Title asChild>{heading}</Dialog.Title> : heading
}
