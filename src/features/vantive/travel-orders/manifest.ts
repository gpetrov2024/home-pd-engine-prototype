import { Inbox } from 'lucide-react'
import { defineModule } from '@/contracts/manifest'

/**
 * Vantive console: incoming travel orders and reorders, pre-filled in MyPD.
 * The specialist checks and sends each one (a travel order only after the
 * nurse approves the trip), then follows its delivery (simulated Pinpoint).
 * Also shows how the home delivery moves around a trip.
 */
export default defineModule({
  id: 'vantive-travel-orders',
  label: 'Incoming orders',
  icon: Inbox,
  path: '/vantive/travel-orders',
  roles: ['vantive-supply-travel'],
  phase: 'phase2',
  owner: 'davin',
  requirements: ['J2-B1-b', 'J3-B2-a', 'J3-B2-b'],
  order: 0,
})
