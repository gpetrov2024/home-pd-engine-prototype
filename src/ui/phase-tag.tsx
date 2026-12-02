import type { Phase } from '@/contracts/manifest'
import { useSession } from '@/app/session'

const labels: Record<Phase, string> = { v1: 'v1', phase2: 'Phase 2', phase3: 'Phase 3' }

/** Release phase tag. Hidden unless the presenter turns on phase labels. */
function PhaseTag({ phase }: { phase: Phase }) {
  const show = useSession((s) => s.showPhases)
  if (!show) return null
  return (
    <span
      data-slot="phase-tag"
      className="inline-flex items-center rounded-lg bg-muted px-2 py-0.5 text-meta font-semibold text-muted-foreground"
    >
      {labels[phase]}
    </span>
  )
}

export { PhaseTag }
