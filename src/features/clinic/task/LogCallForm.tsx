import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useRef, useState, type FormEvent } from 'react'
import { logOutcome } from '@/mocks/api'
import { Button } from '@/ui/button'
import type { RiskListData } from '../risk-list/load'
import { markCallSaving, type RiskListRow } from '../risk-list/rows'
import { NURSE_ID } from '../risk-list/staff'
import { ChoiceGroup, TextField } from './form-parts'
import {
  ACTION_OPTIONS,
  FIELD_ORDER,
  FOLLOWED_OPTIONS,
  REACHED_OPTIONS,
  RESULT_OPTIONS,
  checkLogCall,
  startingValues,
  type LogCallErrors,
  type LogCallValues,
} from './log-call'

/**
 * Log what was done and what happened (J1-B2-c). Saving writes the outcome
 * to Fabric (simulated), which closes the task and sends "task closed".
 */
export function LogCallForm({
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
  const [values, setValues] = useState<LogCallValues>(() =>
    startingValues(row.task.suggestedNextStep.kind),
  )
  const [errors, setErrors] = useState<LogCallErrors>({})
  const [tried, setTried] = useState(false)
  // Optimistic update: the row and the day's count show the call as done the moment the
  // nurse saves, well inside the 400ms Doherty threshold, while the simulated server
  // takes its 300 to 800ms. If it fails, everything goes back and the form says so.
  const save = useMutation({
    mutationFn: logOutcome,
    onMutate: async () => {
      await queryClient.cancelQueries({ queryKey: ['clinic-risk-list'] })
      const before = queryClient.getQueriesData<unknown>({ queryKey: ['clinic-risk-list'] })
      queryClient.setQueriesData<unknown>({ queryKey: ['clinic-risk-list'] }, (data: unknown) =>
        isListData(data)
          ? { ...data, rows: markCallSaving(data.rows, row.patient.id, data.today) }
          : data,
      )
      return { before }
    },
    onError: (_error, _request, context) => {
      context?.before.forEach(([key, data]) => queryClient.setQueryData(key, data))
    },
    onSuccess: () => {
      // Settle the row as plainly done at once, so the form closes before the refetch
      // lands and can't be sent twice.
      queryClient.setQueriesData<unknown>({ queryKey: ['clinic-risk-list'] }, (data: unknown) =>
        isListData(data)
          ? {
              ...data,
              rows: data.rows.map((r) =>
                r.patient.id === row.patient.id && r.call.state === 'done'
                  ? { ...r, call: { state: 'done' as const, on: r.call.on } }
                  : r,
              ),
            }
          : data,
      )
      void queryClient.invalidateQueries({ queryKey: ['clinic-risk-list'] })
      onSaved()
    },
  })

  const set = <K extends keyof LogCallValues>(key: K, value: LogCallValues[K]) => {
    const next = { ...values, [key]: value }
    setValues(next)
    // After a failed save, errors clear as each one is fixed.
    if (tried) setErrors(checkLogCall(next, row.task.id, NURSE_ID).errors)
  }

  const submit = (e: FormEvent) => {
    e.preventDefault()
    if (save.isPending) return
    setTried(true)
    const { errors: found, request } = checkLogCall(values, row.task.id, NURSE_ID)
    setErrors(found)
    if (!request) {
      const first = FIELD_ORDER.find((field) => found[field])
      form.current?.querySelector<HTMLElement>(`[data-field="${first}"]`)?.focus()
      return
    }
    save.mutate(request)
  }

  return (
    <form ref={form} noValidate onSubmit={submit} className="mt-4 flex flex-col gap-5">
      <ChoiceGroup
        legend="What did you do?"
        name="action"
        options={ACTION_OPTIONS}
        value={values.action}
        onChange={(v) => set('action', v)}
        error={errors.action}
      />
      <ChoiceGroup
        legend="Who did you reach?"
        name="reached"
        options={REACHED_OPTIONS}
        value={values.reached}
        onChange={(v) => set('reached', v)}
        error={errors.reached}
      />
      <ChoiceGroup
        legend="What happened?"
        name="result"
        options={RESULT_OPTIONS}
        value={values.result}
        onChange={(v) => set('result', v)}
        error={errors.result}
      />
      <ChoiceGroup
        legend="Did you follow the suggested next step?"
        hint={row.task.suggestedNextStep.text}
        name="followed"
        options={FOLLOWED_OPTIONS}
        value={values.followed}
        onChange={(v) => set('followed', v)}
        error={errors.followed}
      />
      {values.followed === 'no' && (
        <TextField
          label="What did you do instead, and why?"
          name="whyNot"
          value={values.whyNot}
          onChange={(v) => set('whyNot', v)}
          error={errors.whyNot}
        />
      )}
      <TextField
        label="Note"
        optional
        name="note"
        value={values.note}
        onChange={(v) => set('note', v)}
      />

      {save.isError && (
        <p role="alert" className="text-sm font-medium text-risk-high">
          The call didn’t save, so the task is still open. Your answers are still here. Try again.
        </p>
      )}
      <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap">
        <Button type="submit" forward={!save.isPending} aria-disabled={save.isPending}>
          {save.isPending ? 'Saving…' : 'Save and close task'}
        </Button>
        <Button type="button" variant="secondary" onClick={onCancel} disabled={save.isPending}>
          Cancel
        </Button>
      </div>
    </form>
  )
}

/** The Today's calls list, as opposed to the other caches under its key (a patient, unread counts). */
function isListData(data: unknown): data is RiskListData {
  return typeof data === 'object' && data !== null && 'rows' in data && 'today' in data
}
