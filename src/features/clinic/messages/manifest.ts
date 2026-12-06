import { MessageCircle } from 'lucide-react'
import { defineModule } from '@/contracts/manifest'

/**
 * Clinic messages (owner: Theo). Care messages from patients and care partners
 * who can't take or make a call, with the nurse's replies. Simulated Azure
 * Communication Services (simulated).
 */
export default defineModule({
  id: 'clinic-messages',
  label: 'Messages',
  icon: MessageCircle,
  path: '/clinic/messages',
  // The manager too, since escalated patients' tasks land with them.
  roles: ['pd-nurse', 'clinic-manager', 'transitional-care'],
  phase: 'phase2',
  owner: 'theo',
  // Proposed ID, not yet in docs/PRD.md or docs/trace.md: confirm with Theo.
  requirements: ['J2-X-c'],
  order: 2.5,
})
