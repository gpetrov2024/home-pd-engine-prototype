import { createFileRoute } from '@tanstack/react-router'
import { z } from 'zod'
import { UnderTheHood } from '@/features/under-the-hood/systems/UnderTheHood'

// ?system= picks the system the About panel describes (so a presenter can deep-link it).
// ?state=loading, error or empty shows that version of the screen on purpose.
const search = z.object({
  system: z.string().optional(),
  state: z.enum(['loading', 'error', 'empty']).optional(),
})

export const Route = createFileRoute('/under-the-hood/')({
  validateSearch: search,
  component: function UnderTheHoodRoute() {
    const { system, state } = Route.useSearch()
    return <UnderTheHood selected={system} preview={state} />
  },
})
