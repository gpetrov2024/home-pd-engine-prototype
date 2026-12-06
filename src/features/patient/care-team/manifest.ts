import { MessageSquare } from 'lucide-react'
import { defineModule } from '@/contracts/manifest'

/**
 * MyPD care team (owner: Dylan). The patient sees who their nurse is and adds,
 * changes or removes their care partner (J2-B1-d). Adding one is the patient's
 * consent to share with them. A signed-in care partner sees the same screen,
 * read only.
 */
export default defineModule({
  id: 'patient-care-team',
  label: 'Care team',
  icon: MessageSquare,
  path: '/patient/care-team',
  roles: ['patient', 'care-partner'],
  phase: 'phase2',
  owner: 'dylan',
  requirements: ['J2-B1-d'],
  order: 40,
})
