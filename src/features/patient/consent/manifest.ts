import { ShieldCheck } from 'lucide-react'
import { defineModule } from '@/contracts/manifest'

/**
 * MyPD sharing settings (owner: Dylan). The patient can stop sharing their
 * treatment data with the engine, or with their care partner. Withdrawing
 * engine consent sends 'consent.withdrawn', and the engine stops scoring them.
 */
export default defineModule({
  id: 'patient-consent',
  label: 'Sharing',
  icon: ShieldCheck,
  path: '/patient/sharing',
  roles: ['patient', 'care-partner'],
  phase: 'v1',
  owner: 'dylan',
  requirements: ['J2-X-b'],
  order: 90,
})
