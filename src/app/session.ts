import { create } from 'zustand'
import { createJSONStorage, persist } from 'zustand/middleware'
import { ROLES, type Role } from '@/contracts/roles'

/**
 * SESSION (assigned to Grace, platform)
 *
 * Fake sign-in state plus presenter settings. Persisted in sessionStorage so
 * switching accounts during a demo keeps everything that happened.
 * Each feature keeps its own state in its own store file; nothing else goes here.
 */

export type ReleaseView = 'full' | 'v1'

interface SessionState {
  role: Role | null
  /** Demo account id within the role. Accounts come from docs/personas.md (Dylan). */
  accountId: string | null
  /** Presenter setting: show v1 / Phase 2 / Phase 3 tags on modules. Off by default. */
  showPhases: boolean
  /** Presenter setting: "full" shows every module (default), "v1" shows pilot scope only. */
  releaseView: ReleaseView
  signIn: (role: Role, accountId?: string | null) => void
  signOut: () => void
  setShowPhases: (value: boolean) => void
  setReleaseView: (value: ReleaseView) => void
}

export const useSession = create<SessionState>()(
  persist(
    (set) => ({
      role: null,
      accountId: null,
      showPhases: false,
      releaseView: 'full',
      signIn: (role, accountId = null) => set({ role, accountId }),
      signOut: () => set({ role: null, accountId: null }),
      setShowPhases: (showPhases) => set({ showPhases }),
      setReleaseView: (releaseView) => set({ releaseView }),
    }),
    {
      name: 'pd-demo-session',
      storage: createJSONStorage(() => sessionStorage),
      // A saved role this build doesn't know (an old tab, a renamed role) signs out
      // instead of crashing the whole app.
      merge: (saved, current) => {
        const next = { ...current, ...(saved as Partial<SessionState>) }
        return next.role && !ROLES.some((r) => r.id === next.role)
          ? { ...next, role: null, accountId: null }
          : next
      },
    },
  ),
)
