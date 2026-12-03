import { createFileRoute } from '@tanstack/react-router'
import { z } from 'zod'
import { CareTeam } from '@/features/patient/care-team/CareTeam'

// ?state=loading or error shows that version of the screen on purpose.
const search = z.object({ state: z.enum(['loading', 'error']).optional() })

export const Route = createFileRoute('/patient/care-team')({
  validateSearch: search,
  component: function CareTeamRoute() {
    return <CareTeam preview={Route.useSearch().state} />
  },
})
