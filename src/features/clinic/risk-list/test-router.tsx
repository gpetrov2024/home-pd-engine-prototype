import {
  createMemoryHistory,
  createRootRoute,
  createRoute,
  createRouter,
  RouterProvider,
} from '@tanstack/react-router'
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
  return render(<RouterProvider router={router} />)
}
