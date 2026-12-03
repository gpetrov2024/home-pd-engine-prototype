import { defineModule } from '@/contracts/manifest'

export default defineModule({
  id: 'clinic-risk-list',
  label: 'Today’s calls',
  path: '/clinic/risk-list',
  roles: ['pd-nurse', 'clinic-manager'],
  phase: 'v1',
  owner: 'theo',
  // J1-B1-a: ranked risk list with top reasons. J1-B1-b: filters for new patients and overdue tasks.
  // J1-X-b: the baseline reset note on the patient's row.
  requirements: ['J1-B1-a', 'J1-B1-b', 'J1-X-b'],
  order: 1,
})
