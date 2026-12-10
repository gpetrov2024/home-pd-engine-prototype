import {
  createMemoryHistory,
  createRootRoute,
  createRoute,
  createRouter,
  RouterProvider,
} from '@tanstack/react-router'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render } from '@testing-library/react'
import type { ReactNode } from 'react'
import { parseRiskListSearch } from './rows'

/** Test helper: renders `ui` on /clinic/risk-list, so links to that page work. */
export async function renderOnRiskList(ui: ReactNode, url = '/clinic/risk-list') {
  const root = createRootRoute()
  const page = createRoute({
    getParentRoute: () => root,
    path: '/clinic/risk-list',
    validateSearch: parseRiskListSearch,
    component: () => ui,
  })
  const router = createRouter({
    routeTree: root.addChildren([page]),
    history: createMemoryHistory({ initialEntries: [url] }),
  })
  await router.load()
  // Rows prefetch a patient's panel on hover intent, so they need a query client.
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(
    <QueryClientProvider client={client}>
      <RouterProvider router={router} />
    </QueryClientProvider>,
  )
}
