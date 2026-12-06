import { Plane } from 'lucide-react'
import { defineModule } from '@/contracts/manifest'

/**
 * Trips (owner: Theo). The nurse sees a trip a patient planned in MyPD
 * ('trip.requested') and approves the trip and the airline letter ('trip.approved').
 */
export default defineModule({
  id: 'clinic-trips',
  label: 'Trips',
  icon: Plane,
  path: '/clinic/trips',
  roles: ['pd-nurse'],
  phase: 'phase2',
  owner: 'theo',
  // J3-X-a: the nurse sees the trip and approves it and the airline letter.
  requirements: ['J3-X-a'],
  order: 3,
})
