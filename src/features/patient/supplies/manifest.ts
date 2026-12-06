import { Package } from 'lucide-react'
import { defineModule } from '@/contracts/manifest'

/**
 * MyPD supplies (owner: Dylan). Days of supplies left, estimated from cycler
 * use, and a suggested reorder confirmed in one tap with a delivery window.
 * Confirming sends 'reorder.confirmed' for the Vantive console.
 */
export default defineModule({
  id: 'patient-supplies',
  label: 'Supplies',
  icon: Package,
  path: '/patient/supplies',
  roles: ['patient', 'care-partner'],
  phase: 'phase2',
  owner: 'dylan',
  requirements: ['J2-B1-a', 'J2-B1-b'],
  order: 20,
})
