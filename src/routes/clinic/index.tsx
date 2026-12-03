import { createFileRoute, redirect } from '@tanstack/react-router'
import { useSession } from '@/app/session'
import { ClinicHome } from '@/features/clinic/home/ClinicHome'
import { clinicLanding } from '@/features/clinic/home/landing'

// Keep route files thin: they only connect a URL to a screen in src/features.
// The nurse and clinic manager open on Today's calls, like the Vantive console opens on its queue.
export const Route = createFileRoute('/clinic/')({
  beforeLoad: () => {
    const to = clinicLanding(useSession.getState().role)
    if (to) throw redirect({ to, replace: true })
  },
  component: ClinicHome,
})
