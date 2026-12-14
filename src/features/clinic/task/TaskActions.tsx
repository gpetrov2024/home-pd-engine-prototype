import {
  AnimatePresence,
  motion,
  useIsPresent,
  useReducedMotion,
  type Variants,
} from 'motion/react'
import { useEffect, useRef, useState, type ReactNode } from 'react'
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
 * The button the nurse pressed grows into its form: the box starts at the
 * button's own edges and its real size animates, so the card and everything
 * under it move with it and the text never stretches. Cancel shrinks it back.
 * It's a spring, so pressing Cancel mid-way reverses from where it is.
 */

type FormMode = 'log' | 'dismiss'
type Mode = 'buttons' | FormMode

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
  const [origin, setOrigin] = useState<Origin>({ top: 0, left: 0, width: 0, height: 0 })
  const logButton = useRef<HTMLButtonElement>(null)
  const dismissButton = useRef<HTMLButtonElement>(null)
  const reduce = useReducedMotion() ?? false
  const buttonFor = (which: FormMode) => (which === 'log' ? logButton : dismissButton).current

  const open = (which: FormMode) => {
    setOrigin(edgesOf(buttonFor(which)))
    setMode(which)
  }

  // Back to the button that opened the form, so keyboard users keep their place.
  const cancel = (from: FormMode) => {
    // Measured again, since the window may have been resized while the form was open.
    setOrigin(edgesOf(buttonFor(from)))
    setMode('buttons')
    requestAnimationFrame(() => buttonFor(from)?.focus())
  }

  const isOpen = mode !== 'buttons'
  return (
    // One grid cell for both, so the box grows over the buttons and sets the height.
    <div className="@container relative mt-4 grid items-start justify-items-start">
      {/* Stays in place while a form is open, so the box has a button to shrink back to. */}
      <motion.div
        inert={isOpen}
        aria-hidden={isOpen}
        initial={false}
        animate={{ opacity: isOpen ? 0 : 1 }}
        transition={{ duration: isOpen ? 0.12 : 0.2, delay: isOpen ? 0 : 0.12, ease: easeBrand }}
        className="col-start-1 row-start-1 flex w-full flex-col gap-3 sm:flex-row sm:flex-wrap"
      >
        <Button ref={logButton} forward onClick={() => open('log')} className="w-full sm:w-auto">
          Log call
        </Button>
        <Button
          ref={dismissButton}
          variant="secondary"
          onClick={() => open('dismiss')}
          className="w-full sm:w-auto"
        >
          Mark as not at risk
        </Button>
      </motion.div>

      <AnimatePresence initial={false} custom={{ origin, reduce }}>
        {mode !== 'buttons' && (
          <GrowingForm
            key={mode}
            title={mode === 'log' ? 'Log call' : 'Mark as not at risk'}
            motionFrom={{ origin, reduce }}
          >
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
          </GrowingForm>
        )}
      </AnimatePresence>
    </div>
  )
}

/** The box that grows from the pressed button's edges to the form's full size, and back. */
function GrowingForm({
  title,
  motionFrom,
  children,
}: {
  title: string
  motionFrom: MotionFrom
  children: ReactNode
}) {
  // False while it shrinks away: no longer a form to use, only a shape on its way out.
  const present = useIsPresent()
  const box = useRef<HTMLElement>(null)

  // The pressed button is now out of reach, so focus moves into what it opened.
  useEffect(() => {
    if (present) box.current?.focus({ preventScroll: true })
  }, [present])

  return (
    <motion.section
      ref={box}
      tabIndex={-1}
      aria-label={title}
      aria-hidden={!present}
      inert={!present}
      data-focus-stage={present ? '' : undefined}
      custom={motionFrom}
      variants={boxMotion}
      initial="button"
      animate="form"
      exit="button"
      className="col-start-1 row-start-1 overflow-hidden border border-input bg-card shadow-overlay outline-none"
    >
      {/* Laid out at its final width from the start (less the border), so lines don't rewrap. */}
      <motion.div custom={motionFrom} variants={contentMotion} className="w-[calc(100cqw-2px)] p-4">
        <h4 className="font-semibold">{title}</h4>
        {children}
      </motion.div>
    </motion.section>
  )
}

/** Where the pressed button sits inside the actions area. */
interface Origin {
  top: number
  left: number
  width: number
  height: number
}

interface MotionFrom {
  origin: Origin
  reduce: boolean
}

function edgesOf(button: HTMLButtonElement | null): Origin {
  return {
    top: button?.offsetTop ?? 0,
    left: button?.offsetLeft ?? 0,
    width: button?.offsetWidth ?? 0,
    height: button?.offsetHeight ?? 0,
  }
}

const resize = (reduce: boolean) => (reduce ? { duration: 0 } : springs.settle)

/** Closing, the box fades only as it nears the button, so it's seen going back there. */
const boxMotion: Variants = {
  button: ({ origin, reduce }: MotionFrom) => ({
    marginTop: origin.top,
    marginLeft: origin.left,
    width: origin.width,
    height: origin.height,
    borderRadius: origin.height / 2,
    opacity: 0,
    transition: {
      ...resize(reduce),
      opacity: { duration: 0.16, delay: reduce ? 0 : 0.16, ease: easeBrand },
    },
  }),
  form: ({ reduce }: MotionFrom) => ({
    marginTop: 0,
    marginLeft: 0,
    width: '100%',
    height: 'auto',
    borderRadius: 12,
    opacity: 1,
    transition: { ...resize(reduce), opacity: { duration: 0.12, ease: easeBrand } },
  }),
}

/** The fields arrive once there's room for them, and leave before the box closes on them. */
const contentMotion: Variants = {
  button: { opacity: 0, transition: { duration: 0.12, ease: easeBrand } },
  form: ({ reduce }: MotionFrom) => ({
    opacity: 1,
    transition: { duration: 0.2, delay: reduce ? 0 : 0.1, ease: easeBrand },
  }),
}
