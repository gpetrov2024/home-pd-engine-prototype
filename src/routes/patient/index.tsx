import { createFileRoute } from '@tanstack/react-router'
import { PatientHome } from '@/features/patient/home/PatientHome'

// Keep route files thin: they only connect a URL to a screen in src/features.
export const Route = createFileRoute('/patient/')({ component: PatientHome })
