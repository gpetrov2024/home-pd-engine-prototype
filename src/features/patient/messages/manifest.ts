import { MessageCircle } from 'lucide-react'
import { defineModule } from '@/contracts/manifest'

/**
 * MyPD messages (owner: Dylan). The patient or care partner messages the care
 * team when they can't take or make a call, and the patient chooses how the
 * team reaches them (phone, text or MyPD). Simulated Azure Communication Services.
 * Reached from the message button in the MyPD header on every screen, and from
 * the home and care team screens. Not a tab of its own.
 */
export default defineModule({
  id: 'patient-messages',
  label: 'Messages',
  icon: MessageCircle,
  path: '/patient/messages',
  roles: ['patient', 'care-partner'],
  phase: 'phase2',
  owner: 'dylan',
  // Proposed ID, not yet in docs/PRD.md or docs/trace.md: confirm with Theo.
  requirements: ['J2-X-c'],
  order: 45,
})
