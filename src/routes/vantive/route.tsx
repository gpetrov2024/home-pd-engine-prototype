import { createFileRoute, Outlet } from '@tanstack/react-router'
import { RoleGate } from '@/app/RoleGate'

// Layout for the Vantive supply and travel area (owner: Davin). The RoleGate keeps other roles out.
export const Route = createFileRoute('/vantive')({
  component: () => (
    <RoleGate area="vantive">
      <Outlet />
    </RoleGate>
  ),
})
