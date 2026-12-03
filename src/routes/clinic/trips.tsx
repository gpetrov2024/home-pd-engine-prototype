import { createFileRoute } from '@tanstack/react-router'
import { Trips } from '@/features/clinic/trips/Trips'
import { parseTripsSearch } from '@/features/clinic/trips/search'

// Keep route files thin: they only connect a URL to a screen in src/features.
export const Route = createFileRoute('/clinic/trips')({
  validateSearch: parseTripsSearch,
  component: Trips,
})
