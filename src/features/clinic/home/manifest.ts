import { House } from 'lucide-react'
import { defineModule } from '@/contracts/manifest'

export default defineModule({
  id: 'clinic-home',
  label: 'Home',
  icon: House,
  path: '/clinic',
  roles: ['pd-nurse', 'clinic-manager', 'transitional-care'],
  phase: 'v1',
  owner: 'theo',
  // J1-B1-a: opens on the top of the ranked list with its reasons. J1-B2-b: the manager's
  // home leads with tasks still open past day 5.
  requirements: ['J1-B1-a', 'J1-B2-b'],
  order: 0,
})
