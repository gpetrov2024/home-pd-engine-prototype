import { createFileRoute } from '@tanstack/react-router'
import { z } from 'zod'
import { SharingSettings } from '@/features/patient/consent/SharingSettings'

// ?state=loading or error shows that version of the screen on purpose.
const search = z.object({ state: z.enum(['loading', 'error']).optional() })

export const Route = createFileRoute('/patient/sharing')({
  validateSearch: search,
  component: function SharingRoute() {
    return <SharingSettings preview={Route.useSearch().state} />
  },
})
