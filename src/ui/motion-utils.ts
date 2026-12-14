import type { Transition } from 'motion/react'

/** Motion constants and helpers shared by src/ui/motion.tsx and features (DESIGN.md section 10). */

/**
 * Spring presets. `snappy` for small controls. `settle` for panels and layout: no bounce,
 * and within 2% of its end by the 320ms DESIGN.md gives reveals.
 */
export const springs = {
  snappy: { type: 'spring', stiffness: 520, damping: 38, mass: 0.7 },
  settle: { type: 'spring', visualDuration: 0.26, bounce: 0 },
} satisfies Record<string, Transition>

/** The brand curve as a motion easing array (matches `--ease-brand`). */
export const easeBrand = [0.23, 1, 0.32, 1] as const

/** A CSS-safe view-transition-name for a patient, shared by their name on every screen. */
export const patientTransitionName = (patientId: string) =>
  `patient-${patientId.replace(/[^a-zA-Z0-9-]/g, '-')}`
