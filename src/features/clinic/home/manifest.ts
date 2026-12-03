import { defineModule } from '@/contracts/manifest'

export default defineModule({
  id: 'clinic-home',
  label: 'Home',
  path: '/clinic',
  roles: ['pd-nurse', 'clinic-manager', 'transitional-care'],
  phase: 'v1',
  owner: 'theo',
  order: 0,
})
