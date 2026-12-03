import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useRef, useState, type FormEvent } from 'react'
import { logOutcome } from '@/mocks/api'
import { Button } from '@/ui/button'
import type { RiskListRow } from '../risk-list/rows'
import { NURSE_ID } from '../risk-list/staff'
import { checkDismissal } from './dismiss'
import { TextField } from './form-parts'

/**
 * Dismiss a flag as not at risk, with a short reason (J1-B2-d). Saving closes
 * the task, takes the patient off today's list and teaches the model.
 */
export function DismissForm({
  row,
  onCancel,
  onSaved,
}: {
  row: RiskListRow
  onCancel: () => void
  onSaved: () => void
}) {
  const queryClient = useQueryClient()
  const form = useRef<HTMLFormElement>(null)
  const [reason, setReason] = useState('')
  const [error, setError] = useState<string>()
  const [tried, setTried] = useState(false)
  const save = useMutation({
    mutationFn: logOutcome,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['clinic-risk-list'] })
      onSaved()
    },
  })

  const submit = (e: FormEvent) => {
    e.preventDefault()
    if (save.isPending) return
    setTried(true)
    const result = checkDismissal(reason, row.task.id, NURSE_ID)
    setError(result.error)
    if (!result.request) {
      form.current?.querySelector<HTMLElement>('[data-field="reason"]')?.focus()
      return
    }
    save.mutate(result.request)
  }

  return (
    <form ref={form} noValidate onSubmit={submit} className="mt-4 flex flex-col gap-5">
      <TextField
        label="Why isn’t this patient at risk?"
        hint="The engine learns from your reason."
        name="reason"
        value={reason}
        onChange={(v) => {
          setReason(v)
          // After a failed save, the error clears once there's a reason.
          if (tried) setError(checkDismissal(v, row.task.id, NURSE_ID).error)
        }}
        error={error}
      />
      {save.isError && (
        <p role="alert" className="text-sm font-medium text-risk-high">
          This didn’t save, so the task is still open. Your reason is still here. Try again.
        </p>
      )}
      <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap">
        <Button type="submit" aria-disabled={save.isPending}>
          {save.isPending ? 'Saving…' : 'Mark as not at risk'}
        </Button>
        <Button type="button" variant="secondary" onClick={onCancel} disabled={save.isPending}>
          Cancel
        </Button>
      </div>
    </form>
  )
}
