import { defineModule } from '@/contracts/manifest'

export default defineModule({
  id: 'vantive-home',
  label: 'Home',
  path: '/vantive',
  roles: ['vantive-supply-travel'],
  phase: 'phase2',
  owner: 'davin',
  order: 0,
})
