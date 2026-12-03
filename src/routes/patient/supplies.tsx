import { createFileRoute } from '@tanstack/react-router'
import { z } from 'zod'
import { SuppliesScreen } from '@/features/patient/supplies/SuppliesScreen'

// ?state=loading, empty or error shows that version of the screen on purpose.
const search = z.object({ state: z.enum(['loading', 'empty', 'error']).optional() })

export const Route = createFileRoute('/patient/supplies')({
  validateSearch: search,
  component: function SuppliesRoute() {
    return <SuppliesScreen preview={Route.useSearch().state} />
  },
})
