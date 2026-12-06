import { Workflow } from 'lucide-react'
import { defineModule } from '@/contracts/manifest'

/**
 * Under the hood: the presenter's view of each simulated system as one night
 * passes through it, with the demo controls (clock, scenarios, reset, phase
 * labels). It makes the engine's own logic visible: the baseline reset after a
 * prescription change and the tighter thresholds for new patients.
 */
export default defineModule({
  id: 'under-the-hood-systems',
  label: 'How it works',
  icon: Workflow,
  path: '/under-the-hood',
  roles: ['presenter'],
  phase: 'v1',
  owner: 'davin',
  requirements: ['J1-X-a', 'J2-B2-a'],
  order: 0,
})
