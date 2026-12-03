import { defineModule } from '@/contracts/manifest'

/**
 * Vantive console: incoming travel orders, pre-filled from the patient's trip
 * request. The specialist checks and sends each one after the nurse approves
 * the trip. Also shows how the home delivery moves around the trip.
 */
export default defineModule({
  id: 'vantive-travel-orders',
  label: 'Travel orders',
  path: '/vantive/travel-orders',
  roles: ['vantive-supply-travel'],
  phase: 'phase2',
  owner: 'davin',
  requirements: ['J3-B2-a', 'J3-B2-b'],
  order: 0,
})
