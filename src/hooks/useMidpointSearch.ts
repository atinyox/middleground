import { useCallback } from 'react'
import { useAppStore } from '../store/appStore'
import { computeGeographicMidpoint } from '../utils/geo'
import { searchPlaces } from '../utils/places'

// Shared by every component using the hook, so only the newest search can write results
let latestSearch = 0

export function useMidpointSearch() {
  const setSearchState = useAppStore((s) => s.setSearchState)

  const runSearch = useCallback(async () => {
    // Read fresh from store so stale closures don't cause missed updates
    const { addresses, bobaMode, setSelectedPlaceId } = useAppStore.getState()
    const geocoded = addresses
      .filter((a) => a.geocoded !== null)
      .map((a) => a.geocoded!)

    if (geocoded.length < 2) {
      setSearchState({ status: 'error', error: 'Enter at least 2 addresses.' })
      return
    }

    const search = ++latestSearch
    const midpoint = computeGeographicMidpoint(geocoded)
    setSelectedPlaceId(null)
    setSearchState({
      status: 'searching',
      error: undefined,
      geographicMidpoint: midpoint,
      places: [],
    })

    try {
      const result = await searchPlaces(midpoint, bobaMode)
      if (search !== latestSearch) return
      setSearchState({ status: 'done', ...result })
    } catch (err) {
      if (search !== latestSearch) return
      setSearchState({
        status: 'error',
        error: err instanceof Error ? err.message : 'Search failed.',
      })
    }
  }, [setSearchState])

  return { runSearch }
}
