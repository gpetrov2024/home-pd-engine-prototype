import { createFileRoute } from '@tanstack/react-router'
import { z } from 'zod'
import { MessagesInbox } from '@/features/clinic/messages/MessagesInbox'

// Keep route files thin: they only connect a URL to a screen in src/features.
// ?patient= opens that patient's thread, so a presenter can deep-link it.
// ?state=loading, error or empty shows that version of the inbox on purpose.
const search = z.object({
  patient: z.string().min(1).optional().catch(undefined),
  state: z.enum(['loading', 'error', 'empty']).optional().catch(undefined),
})

export const Route = createFileRoute('/clinic/messages')({
  validateSearch: search,
  component: MessagesInbox,
})
