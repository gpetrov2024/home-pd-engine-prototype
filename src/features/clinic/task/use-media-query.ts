import { useSyncExternalStore } from 'react'

/** True while the media query matches, e.g. "(min-width: 80rem)". */
export function useMediaQuery(query: string): boolean {
  return useSyncExternalStore(
    (onChange) => {
      const list = window.matchMedia(query)
      list.addEventListener('change', onChange)
      return () => list.removeEventListener('change', onChange)
    },
    () => window.matchMedia(query).matches,
    () => false,
  )
}

/** 1280px and up: the patient panel sits beside the list (revised v3). */
export const WIDE_SCREEN = '(min-width: 80rem)'
