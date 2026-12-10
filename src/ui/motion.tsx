import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { ChevronDown } from 'lucide-react'
import { useId, useState, type ReactNode } from 'react'
import { cn } from '@/lib/utils'
import { easeBrand } from './motion-utils'

/**
 * MOTION PRIMITIVES (Grace, platform). DESIGN.md section 10.
 *
 * Every piece here answers something the person did: it confirms, expands or
 * swaps. Nothing moves on page load. Springs and CSS transitions are used
 * instead of fixed keyframes wherever a second press could land mid-flight,
 * so the motion reverses from where it is (interruptible). With reduced motion,
 * movement and blur drop out and the fades stay.
 */

/**
 * Crossfades one icon into another with a short blur, so the swap reads as one
 * object changing rather than two objects trading places. Key it by state.
 */
export function IconSwap({
  swapKey,
  children,
  className,
}: {
  swapKey: string
  children: ReactNode
  className?: string
}) {
  const reduce = useReducedMotion()
  return (
    <span className={cn('relative inline-grid place-items-center', className)}>
      <AnimatePresence mode="popLayout" initial={false}>
        <motion.span
          key={swapKey}
          className="col-start-1 row-start-1 inline-flex"
          initial={reduce ? { opacity: 0 } : { opacity: 0, scale: 0.6, filter: 'blur(4px)' }}
          animate={{ opacity: 1, scale: 1, filter: 'blur(0px)' }}
          exit={reduce ? { opacity: 0 } : { opacity: 0, scale: 0.6, filter: 'blur(4px)' }}
          transition={{ duration: 0.2, ease: easeBrand }}
        >
          {children}
        </motion.span>
      </AnimatePresence>
    </span>
  )
}

/**
 * Plays one ring pulse around a success mark when it appears, then stays still.
 * Pass a new `pulseKey` to play it again for a new success.
 */
export function SuccessPulse({
  pulseKey,
  children,
  className,
}: {
  pulseKey: string | number
  children: ReactNode
  className?: string
}) {
  return (
    <span
      key={pulseKey}
      data-slot="success-pulse"
      className={cn('inline-flex shrink-0 animate-success-pulse rounded-full', className)}
    >
      {children}
    </span>
  )
}

/**
 * Progressive disclosure. The trigger is a full-width 44px button with a caret
 * that turns. The panel grows from its own height (grid rows 0fr to 1fr, a CSS
 * transition, so a second press reverses it mid-way), its content is revealed
 * top-down by a mask, and its direct children arrive in a short stagger.
 */
export function Disclosure({
  summary,
  children,
  defaultOpen = false,
  className,
  triggerClassName,
}: {
  summary: ReactNode
  children: ReactNode
  defaultOpen?: boolean
  className?: string
  triggerClassName?: string
}) {
  const [open, setOpen] = useState(defaultOpen)
  const id = useId()
  return (
    <div className={className} data-state={open ? 'open' : 'closed'}>
      <button
        type="button"
        aria-expanded={open}
        aria-controls={id}
        onClick={() => setOpen((o) => !o)}
        className={cn(
          'group/disclosure flex min-h-11 w-full items-center justify-between gap-3 rounded-lg text-left font-medium outline-none focus-visible:ring-2 focus-visible:ring-ring',
          triggerClassName,
        )}
      >
        <span className="min-w-0">{summary}</span>
        <ChevronDown
          aria-hidden="true"
          strokeWidth={1.75}
          className="size-5 shrink-0 text-muted-foreground transition-transform duration-200 ease-brand group-aria-expanded/disclosure:rotate-180"
        />
      </button>
      <div
        id={id}
        inert={!open}
        className={cn(
          'grid transition-[grid-template-rows,opacity] duration-320 ease-brand motion-reduce:transition-opacity',
          open ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0',
        )}
      >
        <div className="min-h-0 overflow-hidden">
          <Stagger
            key={open ? 'open' : 'closed'}
            active={open}
            className={cn('pt-1', open && 'animate-mask-reveal')}
          >
            {children}
          </Stagger>
        </div>
      </div>
    </div>
  )
}

/**
 * Children rise in one after another, 40ms apart. Only for content the person
 * just asked to see (an expanded section, a revealed list), never on page load.
 */
export function Stagger({
  children,
  className,
  step = 40,
  active = true,
}: {
  children: ReactNode
  className?: string
  step?: number
  /** False renders the children still, for a collapsed or settled state. */
  active?: boolean
}) {
  return (
    <div
      className={cn(active && '[&>*]:animate-rise', className)}
      ref={(el) => {
        if (!el) return
        Array.from(el.children).forEach((child, i) => {
          if (child instanceof HTMLElement) child.style.animationDelay = `${i * step}ms`
        })
      }}
    >
      {children}
    </div>
  )
}
