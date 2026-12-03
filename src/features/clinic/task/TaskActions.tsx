import { useRef, useState } from 'react'
import { Button } from '@/ui/button'
import type { RiskListRow } from '../risk-list/rows'
import { DismissForm } from './DismissForm'
import { LogCallForm } from './LogCallForm'

/**
 * "Log call" and "Mark as not at risk" under the suggested next step
 * (J1-B2-c, J1-B2-d, #34). Each one opens its form in the panel, so the
 * reasons and nights stay in view while the nurse fills it in.
 */

type Mode = 'buttons' | 'log' | 'dismiss'

/** What the nurse just saved, so the page can confirm it. */
export type SavedAction = 'logged' | 'dismissed' | 'exited'

export function TaskActions({
  row,
  onSaved,
}: {
  row: RiskListRow
  onSaved: (action: SavedAction) => void
}) {
  const [mode, setMode] = useState<Mode>('buttons')
  const logButton = useRef<HTMLButtonElement>(null)
  const dismissButton = useRef<HTMLButtonElement>(null)

  // Back to the button that opened the form, so keyboard users keep their place.
  const cancel = (from: Exclude<Mode, 'buttons'>) => {
    setMode('buttons')
    requestAnimationFrame(() => (from === 'log' ? logButton : dismissButton).current?.focus())
  }

  if (mode === 'buttons') {
    return (
      <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
        <Button ref={logButton} forward onClick={() => setMode('log')}>
          Log call
        </Button>
        <Button ref={dismissButton} variant="secondary" onClick={() => setMode('dismiss')}>
          Mark as not at risk
        </Button>
      </div>
    )
  }

  const title = mode === 'log' ? 'Log call' : 'Mark as not at risk'
  return (
    <section aria-label={title} className="mt-4 border-t pt-4">
      <h4 className="font-semibold">{title}</h4>
      <p className="mt-1 text-sm text-muted-foreground">
        {mode === 'log'
          ? `What you did for ${row.patient.name} and what happened.`
          : `Why ${row.patient.name} isn’t at risk right now.`}
      </p>
      {mode === 'log' ? (
        <LogCallForm row={row} onCancel={() => cancel('log')} onSaved={() => onSaved('logged')} />
      ) : (
        <DismissForm
          row={row}
          onCancel={() => cancel('dismiss')}
          onSaved={() => onSaved('dismissed')}
        />
      )}
    </section>
  )
}
