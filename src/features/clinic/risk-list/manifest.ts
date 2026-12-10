import { PhoneCall } from 'lucide-react'
import { defineModule } from '@/contracts/manifest'

export default defineModule({
  id: 'clinic-risk-list',
  label: 'Today’s calls',
  icon: PhoneCall,
  path: '/clinic/risk-list',
  roles: ['pd-nurse', 'clinic-manager', 'transitional-care'],
  phase: 'v1',
  owner: 'theo',
  // J1-B1-a: ranked risk list with top reasons. J1-B1-b: filters for new patients and overdue tasks.
  // J1-X-b: the baseline reset note on the patient's row and panel.
  // J1-B2-a: the patient panel with the suggested next step and 5-day clock (src/features/clinic/task).
  // J1-B2-c: the Log call form. J1-B2-d: Mark as not at risk with a reason. Both in the panel.
  requirements: [
    'J1-B1-a',
    'J1-B1-b',
    'J1-X-b',
    'J1-B2-a',
    'J1-B2-c',
    'J1-B2-d',
    'J2-X-a',
    'J2-B1-e',
  ],
  order: 1,
})
