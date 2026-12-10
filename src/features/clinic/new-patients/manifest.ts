import { UserPlus } from 'lucide-react'
import { defineModule } from '@/contracts/manifest'

export default defineModule({
  id: 'clinic-new-patients',
  label: 'New patients',
  icon: UserPlus,
  path: '/clinic/new-patients',
  roles: ['pd-nurse', 'transitional-care'],
  phase: 'v1',
  owner: 'theo',
  // J2-B2-b: the day 0 to 90 view. It also shows early flags from J2-B2-a (engine, Davin).
  requirements: ['J2-B2-b'],
  order: 2,
})
