import { createFileRoute } from '@tanstack/react-router'
import { RiskList } from '@/features/clinic/risk-list/RiskList'
import { parseRiskListSearch } from '@/features/clinic/risk-list/rows'

// Keep route files thin: they only connect a URL to a screen in src/features.
export const Route = createFileRoute('/clinic/risk-list')({
  validateSearch: parseRiskListSearch,
  component: RiskList,
})
