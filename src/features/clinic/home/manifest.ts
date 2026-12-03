import { defineModule } from '@/contracts/manifest'

export default defineModule({
  id: 'clinic-home',
  label: 'Home',
  path: '/clinic',
  // Only the transitional care nurse sees this page. The others open on Today's calls.
  roles: ['transitional-care'],
  phase: 'v1',
  owner: 'theo',
  order: 0,
})
