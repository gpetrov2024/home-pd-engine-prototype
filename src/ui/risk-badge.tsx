import { CircleAlert, CircleCheck, TriangleAlert } from 'lucide-react'
import type { RiskLevel } from '@/contracts/domain'
import { cn } from '@/lib/utils'

const styles = {
  high: {
    Icon: TriangleAlert,
    label: 'High risk',
    text: 'text-risk-high',
    box: 'border-risk-high bg-risk-high-surface',
  },
  medium: {
    Icon: CircleAlert,
    label: 'Medium risk',
    text: 'text-risk-medium',
    box: 'border-risk-medium bg-risk-medium-surface',
  },
  ok: {
    Icon: CircleCheck,
    label: 'On track',
    text: 'text-risk-ok',
    box: 'border-risk-ok bg-risk-ok-surface',
  },
} as const

/**
 * A patient's risk level: icon, text and color together (Figma `Risk badge`).
 * `plain` drops the box, for rows that already sit on a tinted surface.
 */
function RiskBadge({
  level,
  variant = 'badge',
}: {
  level: RiskLevel
  variant?: 'badge' | 'plain'
}) {
  const { Icon, label, text, box } = styles[level]
  return (
    <span
      data-slot="risk-badge"
      data-level={level}
      className={cn(
        'inline-flex shrink-0 items-center gap-1.5 text-sm font-medium whitespace-nowrap',
        text,
        variant === 'badge' && ['rounded-lg border py-1 pr-2.5 pl-2', box],
      )}
    >
      <Icon aria-hidden="true" className="size-4 shrink-0" strokeWidth={1.75} />
      {label}
    </span>
  )
}

export { RiskBadge }
