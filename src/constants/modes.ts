export type SearchMode = 'restaurants' | 'boba' | 'bars'

export const DEFAULT_MODE: SearchMode = 'restaurants'

/** Options in the emoji toggle, in display order. */
export const SEARCH_MODES: Record<SearchMode, { emoji: string; label: string; plural: string }> = {
  restaurants: { emoji: '🍽️', label: 'Restaurants', plural: 'restaurants' },
  boba: { emoji: '🧋', label: 'Boba', plural: 'boba shops' },
  bars: { emoji: '🍺', label: 'Bars', plural: 'bars' },
}

export function isSearchMode(value: string | null): value is SearchMode {
  return value !== null && Object.keys(SEARCH_MODES).includes(value)
}
