import { CircleAlert, CircleCheck, TriangleAlert, type LucideIcon } from 'lucide-react'
import type { RiskLevel } from '@/contracts/domain'
import { cn } from '@/lib/utils'
import { RISK_LABEL, type ClockState } from './rows'

/**
 * STAND-INS for the shared pieces Grace is building (#25). Each one keeps the
 * same job and text, so swapping in the real component is a one-line change
 * where it is used. Delete this file once #25 is merged.
 */

const RISK_CLASSES: Record<RiskLevel, string> = {
  high: 'border-risk-high bg-risk-high-surface text-risk-high',
  medium: 'border-risk-medium bg-risk-medium-surface text-risk-medium',
  ok: 'border-risk-ok bg-risk-ok-surface text-risk-ok',
}

/** Same icons as the v2 hero screen's risk badges. */
const RISK_ICON: Record<RiskLevel, LucideIcon> = {
  high: TriangleAlert,
  medium: CircleAlert,
  ok: CircleCheck,
}

/** Stand-in for the shared risk badge (#25). Text label and icon, never color alone. */
export function RiskLevelStandIn({ level }: { level: RiskLevel }) {
  const Icon = RISK_ICON[level]
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-sm font-medium whitespace-nowrap',
        RISK_CLASSES[level],
      )}
    >
      <Icon aria-hidden="true" className="size-4" />
      {RISK_LABEL[level]}
    </span>
  )
}

/** Stand-in for the shared 5-day clock (#25). Wording follows the clinician voice. */
export function TaskClockStandIn({ clock, escalated }: { clock: ClockState; escalated: boolean }) {
  if (clock.overdueBy > 0) {
    return (
      <div className="text-sm">
        <p className="font-medium text-risk-high">
          {clock.overdueBy} {clock.overdueBy === 1 ? 'day' : 'days'} overdue
        </p>
        {escalated && <p className="text-xs text-muted-foreground">Sent to the clinic manager</p>}
      </div>
    )
  }
  // Only "Day N of 5" for now. "Days left" repeated it; revisit with the shared clock (#25).
  return <p className="text-sm font-medium whitespace-nowrap">Day {clock.day} of 5</p>
}
