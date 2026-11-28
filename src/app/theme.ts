import { useEffect } from 'react'
import { create } from 'zustand'
import { createJSONStorage, persist } from 'zustand/middleware'

/**
 * THEME (assigned to Grace, platform)
 *
 * Light or dark color theme. "system" follows the device setting. The choice is
 * a per-device preference, so it lives in localStorage and survives sign-out
 * and the 'demo.reset' event. index.html applies the stored theme before the
 * app loads so the page never flashes the wrong colors.
 */

export type ThemeChoice = 'system' | 'light' | 'dark'

export const THEME_STORAGE_KEY = 'pd-demo-theme'

interface ThemeState {
  theme: ThemeChoice
  setTheme: (theme: ThemeChoice) => void
}

export const useTheme = create<ThemeState>()(
  persist(
    (set) => ({
      theme: 'system',
      setTheme: (theme) => set({ theme }),
    }),
    { name: THEME_STORAGE_KEY, storage: createJSONStorage(() => localStorage) },
  ),
)

const darkQuery = '(prefers-color-scheme: dark)'

function applyTheme(theme: ThemeChoice) {
  const dark = theme === 'dark' || (theme === 'system' && window.matchMedia(darkQuery).matches)
  document.documentElement.classList.toggle('dark', dark)
}

/** Keeps the <html> class in step with the choice and, for "system", the device. */
export function useApplyTheme() {
  const theme = useTheme((s) => s.theme)
  useEffect(() => {
    applyTheme(theme)
    if (theme !== 'system') return
    const media = window.matchMedia(darkQuery)
    const onChange = () => applyTheme('system')
    media.addEventListener('change', onChange)
    return () => media.removeEventListener('change', onChange)
  }, [theme])
}
