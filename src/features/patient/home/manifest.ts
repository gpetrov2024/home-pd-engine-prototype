import { House } from 'lucide-react'
import { defineModule } from '@/contracts/manifest'

/**
 * MyPD home (owner: Dylan). Answers "Is there anything I need to do today?":
 * the last 7 nights with the check-in, then supplies, then the care partner and
 * trip links. Built from the Figma hero screen "Patient home v2".
 */
export default defineModule({
  id: 'patient-home',
  label: 'Home',
  icon: House,
  path: '/patient',
  roles: ['patient', 'care-partner'],
  phase: 'phase2',
  owner: 'dylan',
  requirements: ['J2-B1-a'],
  order: 0,
})
