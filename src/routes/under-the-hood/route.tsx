import { createFileRoute, Outlet } from '@tanstack/react-router'
import { RoleGate } from '@/app/RoleGate'

// Layout for the Under the hood area (owner: Davin). The RoleGate keeps other roles out.
export const Route = createFileRoute('/under-the-hood')({
  component: () => (
    <RoleGate area="under-the-hood">
      <Outlet />
    </RoleGate>
  ),
})
