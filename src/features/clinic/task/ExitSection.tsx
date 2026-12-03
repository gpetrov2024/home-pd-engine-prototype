import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useRef, useState, type FormEvent } from 'react'
import type { ExitReason, ExitReasonCode } from '@/contracts/domain'
import { recordExit } from '@/mocks/api'
import { Button } from '@/ui/button'
import { formatDay } from '../risk-list/header-parts'
import { NURSE_ID } from '../risk-list/staff'
import { checkExit, EXIT_OPTIONS, exitLabel, type ExitErrors } from './exit'
import { ChoiceGroup, TextField } from './form-parts'

const TITLE = 'Record that they left home PD'

/**
 * A quiet action at the bottom of the patient panel (J2-X-a, #43). Coding why a
 * patient left takes them off the lists, stops their nightly score and labels
 * the model. If an exit is already on file, it shows that instead.
 */
export function ExitSection({
  patientId,
  name,
  exit,
  onSaved,
}: {
  patientId: string
  name: string
  exit: ExitReason | null
  onSaved: () => void
}) {
  const [open, setOpen] = useState(false)
  const opener = useRef<HTMLButtonElement>(null)

  if (exit) {
    return (
      <section aria-label="Left home PD" className="mt-6 border-t pt-6">
        <p className="text-sm font-medium">
          Left home PD on {formatDay(exit.date)}: {exitLabel(exit.reason)}
        </p>
        {exit.note && <p className="mt-1 text-sm break-words">{exit.note}</p>}
        <p className="mt-1 text-meta text-muted-foreground">No longer scored</p>
      </section>
    )
  }

  if (!open) {
    return (
      <div className="mt-6 border-t pt-4">
        <Button
          ref={opener}
          variant="quiet"
          className="-ml-5 max-w-full text-center whitespace-normal"
          onClick={() => setOpen(true)}
        >
          {TITLE}
        </Button>
      </div>
    )
  }

  return (
    <section aria-label={TITLE} className="mt-6 border-t pt-6">
      <h4 className="font-semibold">{TITLE}</h4>
      <p className="mt-1 text-sm text-muted-foreground">
        For when {name} has stopped home PD for good.
      </p>
      <ExitForm
        patientId={patientId}
        name={name}
        onCancel={() => {
          setOpen(false)
          // Back to the button that opened the form, so keyboard users keep their place.
          requestAnimationFrame(() => opener.current?.focus())
        }}
        onSaved={onSaved}
      />
    </section>
  )
}

function ExitForm({
  patientId,
  name,
  onCancel,
  onSaved,
}: {
  patientId: string
  name: string
  onCancel: () => void
  onSaved: () => void
}) {
  const queryClient = useQueryClient()
  const form = useRef<HTMLFormElement>(null)
  const [reason, setReason] = useState<ExitReasonCode>()
  const [note, setNote] = useState('')
  const [errors, setErrors] = useState<ExitErrors>({})
  const [tried, setTried] = useState(false)
  const save = useMutation({
    mutationFn: recordExit,
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['clinic-risk-list'] })
      onSaved()
    },
  })

  const recheck = (r: ExitReasonCode | undefined, n: string) => {
    // After a failed save, each error clears as soon as it's fixed.
    if (tried) setErrors(checkExit(r, n, patientId, NURSE_ID).errors)
  }

  const submit = (e: FormEvent) => {
    e.preventDefault()
    if (save.isPending) return
    setTried(true)
    const result = checkExit(reason, note, patientId, NURSE_ID)
    setErrors(result.errors)
    if (!result.request) {
      const first = result.errors.reason ? 'reason' : 'note'
      form.current?.querySelector<HTMLElement>(`[data-field="${first}"]`)?.focus()
      return
    }
    save.mutate(result.request)
  }

  return (
    <form ref={form} noValidate onSubmit={submit} className="mt-4 flex flex-col gap-5">
      <ChoiceGroup
        legend="Why did they leave home PD?"
        name="reason"
        options={EXIT_OPTIONS}
        value={reason}
        onChange={(v) => {
          setReason(v)
          recheck(v, note)
        }}
        error={errors.reason}
      />
      <TextField
        label="Note"
        hint={reason === 'other' ? 'Needed for “Other reason”.' : undefined}
        optional={reason !== 'other'}
        name="note"
        value={note}
        onChange={(v) => {
          setNote(v)
          recheck(reason, v)
        }}
        error={errors.note}
      />
      <p className="text-sm">This takes {name} off your lists and stops their nightly score.</p>
      {save.isError && (
        <p role="alert" className="text-sm font-medium text-risk-high">
          This didn’t save, so nothing changed. Your answers are still here. Try again.
        </p>
      )}
      <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap">
        <Button
          type="submit"
          aria-disabled={save.isPending}
          className="max-w-full text-center whitespace-normal"
        >
          {save.isPending ? 'Saving…' : 'Record exit and stop scoring'}
        </Button>
        <Button type="button" variant="secondary" onClick={onCancel} disabled={save.isPending}>
          Cancel
        </Button>
      </div>
    </form>
  )
}
