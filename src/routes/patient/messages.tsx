import { createFileRoute } from '@tanstack/react-router'
import { z } from 'zod'
import { MessagesScreen } from '@/features/patient/messages/MessagesScreen'

// ?state=loading, error or empty shows that version of the screen on purpose.
const search = z.object({ state: z.enum(['loading', 'error', 'empty']).optional() })

export const Route = createFileRoute('/patient/messages')({
  validateSearch: search,
  component: function MessagesRoute() {
    return <MessagesScreen preview={Route.useSearch().state} />
  },
})
