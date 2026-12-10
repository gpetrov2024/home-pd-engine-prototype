import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { createRouter, RouterProvider } from '@tanstack/react-router'
import { MotionConfig } from 'motion/react'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import { seedFirstNight } from '@/engine/simulation'
import { routeTree } from './routeTree.gen'

// Assigned to Grace (platform). Analysts should not need to edit this file.

const queryClient = new QueryClient({
  defaultOptions: { queries: { staleTime: 30_000, retry: 1 } },
})

const router = createRouter({ routeTree, context: { queryClient } })

declare module '@tanstack/react-router' {
  interface Register {
    router: typeof router
  }
}

async function start() {
  // Start the mock APIs before the app renders, so every request is simulated.
  const { worker } = await import('./mocks/browser')
  await worker.start({ quiet: true })
  seedFirstNight()

  createRoot(document.getElementById('root')!).render(
    <StrictMode>
      {/* Motion follows the device's reduce-motion setting: layout moves become fades. */}
      <MotionConfig reducedMotion="user">
        <QueryClientProvider client={queryClient}>
          <RouterProvider router={router} />
        </QueryClientProvider>
      </MotionConfig>
    </StrictMode>,
  )
}

void start()
