import type { PreviewState } from '@/mocks/api'

export interface NewPatientsSearch {
  state?: PreviewState
}

const PREVIEW_STATES: readonly PreviewState[] = ['loading', 'empty', 'error']

/** ?state=loading, empty or error shows that version of the page on purpose. */
export function parseNewPatientsSearch(search: Record<string, unknown>): NewPatientsSearch {
  const state = PREVIEW_STATES.find((s) => s === search.state)
  return state ? { state } : {}
}
