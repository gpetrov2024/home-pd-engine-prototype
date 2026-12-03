import { createFileRoute } from '@tanstack/react-router'
import { ClinicHome } from '@/features/clinic/home/ClinicHome'

// Keep route files thin: they only connect a URL to a screen in src/features.
export const Route = createFileRoute('/clinic/')({ component: ClinicHome })
