import { createFileRoute } from '@tanstack/react-router'
import { z } from 'zod'
import { TripRequest } from '@/features/patient/trip/TripRequest'

// ?state=loading or error shows that version of the screen on purpose.
const search = z.object({ state: z.enum(['loading', 'error']).optional() })

export const Route = createFileRoute('/patient/trip')({
  validateSearch: search,
  component: function TripRoute() {
    return <TripRequest preview={Route.useSearch().state} />
  },
})
