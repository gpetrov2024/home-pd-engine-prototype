import { AlarmClock } from 'lucide-react'
import { defineModule } from '@/contracts/manifest'

export default defineModule({
  id: 'clinic-escalations',
  label: 'Escalations',
  icon: AlarmClock,
  path: '/clinic/escalations',
  roles: ['clinic-manager'],
  phase: 'v1',
  owner: 'theo',
  // J1-B2-b: tasks still open after day 5, for the clinic manager. The weekly huddle summary is not built yet.
  requirements: ['J1-B2-b'],
  order: 2,
})
