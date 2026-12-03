import { Dialog } from 'radix-ui'
import { X } from 'lucide-react'
import type { ReactNode } from 'react'
import type { IsoDate } from '@/contracts/domain'
import { Button } from '@/ui/button'
import { FiveDayClock } from '@/ui/five-day-clock'
import { RiskBadge } from '@/ui/risk-badge'
import { patientLinkId } from '../risk-list/row-parts'
import { patientContext, type RiskListRow } from '../risk-list/rows'

/**
 * The patient's task (J1-B2-a, #33), from the revised v3 hero screen.
 * From 1280px up it sits beside the list. Below that it slides in over the
 * list, and Esc, the close button or a tap outside closes it.
 * Owner: Theo.
 */
export function PatientPanel({
  row,
  today,
  wide,
  onClose,
}: {
  row: RiskListRow
  today: IsoDate
  wide: boolean
  onClose: () => void
}) {
  const titleId = `patient-panel-${row.patient.id}`
  const body = <PanelBody row={row} today={today} titleId={titleId} inDialog={!wide} />

  if (wide) {
    return (
      <aside
        aria-labelledby={titleId}
        className="sticky top-6 self-start rounded-xl border bg-card p-6"
      >
        {body}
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
            e.preventDefault()
            // Wait a frame, since the list redraws when the URL drops ?patient.
            const id = patientLinkId(row.patient.id)
            requestAnimationFrame(() => document.getElementById(id)?.focus())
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
          {body}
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
}: {
  row: RiskListRow
  today: IsoDate
  titleId: string
  inDialog: boolean
}) {
  return (
    <div>
      <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-2">
        <PanelTitle id={titleId} inDialog={inDialog}>
          {row.patient.name}
        </PanelTitle>
        <RiskBadge level={row.score.level} />
      </div>
      <p className="mt-1 text-sm text-muted-foreground">{patientContext(row, today)}</p>
      <div className="mt-2">
        <FiveDayClock createdOn={row.task.createdOn} now={new Date(`${today}T12:00:00`)} />
      </div>
      {/* Step 2 of #33 fills in contact, reasons, the last 14 nights and the suggested next step. */}
    </div>
  )
}

/** A heading in the side panel, and the dialog's title when the panel slides in. */
function PanelTitle({
  id,
  inDialog,
  children,
}: {
  id: string
  inDialog: boolean
  children: ReactNode
}) {
  // In the dialog, Radix gives the title its own id and labels the dialog with it.
  const heading = (
    <h2 {...(inDialog ? {} : { id })} className="text-title font-semibold break-words text-balance">
      {children}
    </h2>
  )
  return inDialog ? <Dialog.Title asChild>{heading}</Dialog.Title> : heading
}
