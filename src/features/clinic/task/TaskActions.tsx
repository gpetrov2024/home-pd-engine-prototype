import { LayoutGroup, motion, useReducedMotion } from 'motion/react'
import { useId, useRef, useState } from 'react'
import { Button } from '@/ui/button'
import { easeBrand, springs } from '@/ui/motion-utils'
import type { RiskListRow } from '../risk-list/rows'
import { DismissForm } from './DismissForm'
import { LogCallForm } from './LogCallForm'

/**
 * "Log call" and "Mark as not at risk" under the suggested next step
 * (J1-B2-c, J1-B2-d, #34). Each one opens its form in the panel, so the
 * reasons and nights stay in view while the nurse fills it in.
 *
 * The button the nurse pressed grows into its form: both share one surface
 * (a motion layoutId), so the box expands from the button's own edges instead
 * of the button vanishing and a form appearing elsewhere. Cancel shrinks it back.
 * It's a spring, so pressing Cancel mid-way reverses from where it is.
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

  const group = useId()
  const reduce = useReducedMotion()
  const surface = (which: Exclude<Mode, 'buttons'>) => `${group}-${which}-surface`
  const layout = reduce ? { duration: 0 } : springs.settle

  if (mode === 'buttons') {
    return (
      <LayoutGroup id={group}>
        <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
          <motion.div
            layoutId={surface('log')}
            transition={layout}
            className="rounded-full"
            style={{ borderRadius: 9999 }}
          >
            <Button
              ref={logButton}
              forward
              onClick={() => setMode('log')}
              className="w-full sm:w-auto"
            >
              Log call
            </Button>
          </motion.div>
          <motion.div
            layoutId={surface('dismiss')}
            transition={layout}
            className="rounded-full"
            style={{ borderRadius: 9999 }}
          >
            <Button
              ref={dismissButton}
              variant="secondary"
              onClick={() => setMode('dismiss')}
              className="w-full sm:w-auto"
            >
              Mark as not at risk
            </Button>
          </motion.div>
        </div>
      </LayoutGroup>
    )
  }

  const title = mode === 'log' ? 'Log call' : 'Mark as not at risk'
  return (
    <LayoutGroup id={group}>
      <motion.section
        layoutId={surface(mode)}
        transition={layout}
        style={{ borderRadius: 12 }}
        aria-label={title}
        data-focus-stage
        className="mt-4 overflow-hidden border border-input bg-card p-4 shadow-overlay"
      >
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.2, delay: reduce ? 0 : 0.12, ease: easeBrand }}
        >
          <h4 className="font-semibold">{title}</h4>
          <p className="mt-1 text-sm text-muted-foreground">
            {mode === 'log'
              ? `What you did for ${row.patient.name} and what happened.`
              : `Why ${row.patient.name} isn’t at risk right now.`}
          </p>
          {mode === 'log' ? (
            <LogCallForm
              row={row}
              onCancel={() => cancel('log')}
              onSaved={() => onSaved('logged')}
            />
          ) : (
            <DismissForm
              row={row}
              onCancel={() => cancel('dismiss')}
              onSaved={() => onSaved('dismissed')}
            />
          )}
        </motion.div>
      </motion.section>
    </LayoutGroup>
  )
}
