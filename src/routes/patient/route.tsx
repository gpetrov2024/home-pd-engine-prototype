import { createFileRoute, Outlet } from '@tanstack/react-router'
import { LanguageProvider } from '@/app/LanguageProvider'
import { RoleGate } from '@/app/RoleGate'

// Layout for the MyPD (patient app) area (owner: Dylan). The RoleGate keeps other roles out.
export const Route = createFileRoute('/patient')({
  component: () => (
    <RoleGate area="patient">
      <LanguageProvider>
        <Outlet />
      </LanguageProvider>
    </RoleGate>
  ),
})
