import { createFileRoute } from '@tanstack/react-router'
import { RiskList } from '@/features/clinic/risk-list/RiskList'

// Keep route files thin: they only connect a URL to a screen in src/features.
export const Route = createFileRoute('/clinic/risk-list')({ component: RiskList })
