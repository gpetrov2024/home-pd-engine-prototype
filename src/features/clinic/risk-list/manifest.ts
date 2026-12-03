import { defineModule } from '@/contracts/manifest'

export default defineModule({
  id: 'clinic-risk-list',
  label: 'Today’s calls',
  path: '/clinic/risk-list',
  roles: ['pd-nurse', 'clinic-manager'],
  phase: 'v1',
  owner: 'theo',
  // J1-B1-a: ranked risk list with top reasons. J1-B1-b: filters for new patients and overdue tasks.
  // J1-X-b: the baseline reset note on the patient's row and panel.
  // J1-B2-a: the patient panel with the suggested next step and 5-day clock (src/features/clinic/task).
  requirements: ['J1-B1-a', 'J1-B1-b', 'J1-X-b', 'J1-B2-a'],
  order: 1,
})
