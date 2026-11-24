import { defineModule } from '@/contracts/manifest'

export default defineModule({
  id: 'patient-home',
  label: 'Home',
  path: '/patient',
  roles: ['patient', 'care-partner'],
  phase: 'v1',
  owner: 'dylan',
  order: 0,
})
