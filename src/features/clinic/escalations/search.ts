import type { PreviewState } from '@/mocks/api'

/** ?state=loading, empty or error shows that version of the page on purpose. */
export interface EscalationsSearch {
  state?: PreviewState
}

const PREVIEW_STATES: readonly PreviewState[] = ['loading', 'empty', 'error']

export function parseEscalationsSearch(search: Record<string, unknown>): EscalationsSearch {
  const state = PREVIEW_STATES.find((s) => s === search.state)
  return state ? { state } : {}
}
