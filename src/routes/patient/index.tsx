import { createFileRoute } from '@tanstack/react-router'
import { z } from 'zod'
import { PatientHome } from '@/features/patient/home/PatientHome'

// Keep route files thin: they only connect a URL to a screen in src/features.
// ?state=loading, empty or error shows that version of the screen on purpose.
const search = z.object({ state: z.enum(['loading', 'empty', 'error']).optional() })

export const Route = createFileRoute('/patient/')({
  validateSearch: search,
  component: function PatientHomeRoute() {
    return <PatientHome preview={Route.useSearch().state} />
  },
})
