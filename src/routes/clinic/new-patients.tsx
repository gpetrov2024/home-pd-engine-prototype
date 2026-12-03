import { createFileRoute } from '@tanstack/react-router'
import { NewPatients } from '@/features/clinic/new-patients/NewPatients'
import { parseNewPatientsSearch } from '@/features/clinic/new-patients/search'

// Keep route files thin: they only connect a URL to a screen in src/features.
export const Route = createFileRoute('/clinic/new-patients')({
  validateSearch: parseNewPatientsSearch,
  component: NewPatients,
})
