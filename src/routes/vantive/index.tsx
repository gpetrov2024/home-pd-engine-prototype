import { createFileRoute, redirect } from '@tanstack/react-router'

// The Vantive console opens on its travel orders queue.
export const Route = createFileRoute('/vantive/')({
  beforeLoad: () => {
    throw redirect({ to: '/vantive/travel-orders' })
  },
})
