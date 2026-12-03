import { createFileRoute } from '@tanstack/react-router'
import { Escalations } from '@/features/clinic/escalations/Escalations'
import { parseEscalationsSearch } from '@/features/clinic/escalations/search'

// Keep route files thin: they only connect a URL to a screen in src/features.
export const Route = createFileRoute('/clinic/escalations')({
  validateSearch: parseEscalationsSearch,
  component: Escalations,
})
