import type { TripsPreview } from './api'

export interface TripsSearch {
  state?: TripsPreview
}

const PREVIEW_STATES: readonly TripsPreview[] = ['loading', 'empty', 'error']

/** ?state=loading, empty or error shows that version of the page on purpose. */
export function parseTripsSearch(search: Record<string, unknown>): TripsSearch {
  const state = PREVIEW_STATES.find((s) => s === search.state)
  return state ? { state } : {}
}
