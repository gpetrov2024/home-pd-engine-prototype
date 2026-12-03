import { createFileRoute } from '@tanstack/react-router'
import { z } from 'zod'
import { TravelOrders } from '@/features/vantive/travel-orders/TravelOrders'

// ?order= picks an order and ?kind= filters to travel orders or reorders (so a presenter can deep-link them).
// ?state=loading, error, empty or sample shows that version of the screen on purpose.
const search = z.object({
  order: z.string().optional(),
  kind: z.enum(['travel', 'reorder']).optional(),
  state: z.enum(['loading', 'error', 'empty', 'sample']).optional(),
})

export const Route = createFileRoute('/vantive/travel-orders')({
  validateSearch: search,
  component: function TravelOrdersRoute() {
    const { order, kind, state } = Route.useSearch()
    return <TravelOrders selectedId={order} kind={kind} preview={state} />
  },
})
