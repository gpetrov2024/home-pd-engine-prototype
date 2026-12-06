import { Plane } from 'lucide-react'
import { defineModule } from '@/contracts/manifest'

/**
 * MyPD trip request (owner: Dylan). The patient enters trip dates and the
 * address once. Supplies are sized from the prescription, and the request goes
 * to the nurse and the Vantive travel team with 'trip.requested'.
 */
export default defineModule({
  id: 'patient-trip',
  label: 'Trip',
  icon: Plane,
  path: '/patient/trip',
  roles: ['patient'],
  phase: 'phase2',
  owner: 'dylan',
  requirements: ['J3-B2-a'],
  order: 30,
})
