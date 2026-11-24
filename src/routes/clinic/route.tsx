import { createFileRoute, Outlet } from '@tanstack/react-router'
import { RoleGate } from '@/app/RoleGate'

// Layout for the Clinic workspace area (owner: Theo). The RoleGate keeps other roles out.
export const Route = createFileRoute('/clinic')({
  component: () => (
    <RoleGate area="clinic">
      <Outlet />
    </RoleGate>
  ),
})
