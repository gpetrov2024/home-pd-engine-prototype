import { createFileRoute } from '@tanstack/react-router'
import { z } from 'zod'
import { TravelOrders } from '@/features/vantive/travel-orders/TravelOrders'

// ?order= picks an order (so a presenter can deep-link it).
// ?state=loading, error, empty or sample shows that version of the screen on purpose.
const search = z.object({
  order: z.string().optional(),
  state: z.enum(['loading', 'error', 'empty', 'sample']).optional(),
})

export const Route = createFileRoute('/vantive/travel-orders')({
  validateSearch: search,
  component: function TravelOrdersRoute() {
    const { order, state } = Route.useSearch()
    return <TravelOrders selectedId={order} preview={state} />
  },
})
