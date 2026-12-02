import { CircleCheck, OctagonAlert, TriangleAlert } from 'lucide-react'
import type { RiskLevel } from '@/contracts/domain'
import { cn } from '@/lib/utils'

const styles = {
  high: {
    Icon: OctagonAlert,
    label: 'High risk',
    className: 'border-risk-high bg-risk-high-surface text-risk-high',
  },
  medium: {
    Icon: TriangleAlert,
    label: 'Medium risk',
    className: 'border-risk-medium bg-risk-medium-surface text-risk-medium',
  },
  ok: {
    Icon: CircleCheck,
    label: 'On track',
    className: 'border-risk-ok bg-risk-ok-surface text-risk-ok',
  },
} as const

/** A patient's risk level: icon, text and color together (DESIGN.md section 5). */
function RiskBadge({ level }: { level: RiskLevel }) {
  const { Icon, label, className } = styles[level]
  return (
    <span
      data-slot="risk-badge"
      data-level={level}
      className={cn(
        'inline-flex items-center gap-1.5 rounded-lg border px-2 py-1 text-meta font-semibold',
        className,
      )}
    >
      <Icon aria-hidden="true" className="size-4 shrink-0" strokeWidth={1.75} />
      {label}
    </span>
  )
}

export { RiskBadge }
