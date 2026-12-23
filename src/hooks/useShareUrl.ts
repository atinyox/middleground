import { useEffect, useRef } from 'react'
import { useAppStore } from '../store/appStore'
import type { AddressEntry } from '../types'

/**
 * Builds a shareable URL encoding all geocoded addresses as `a` params.
 * Format: ?a=raw|lat|lng  (older links may carry a fourth segment, which is ignored)
 */
export function buildShareUrl(addresses: AddressEntry[]): string {
  const params = new URLSearchParams()
  for (const addr of addresses) {
    if (!addr.geocoded) continue
    const { lat, lng } = addr.geocoded
    params.append('a', [addr.raw, lat.toFixed(5), lng.toFixed(5)].join('|'))
  }
  return `${window.location.origin}${window.location.pathname}?${params.toString()}`
}

/**
 * On mount, reads `a` params from the URL, hydrates the store, then cleans the URL.
 * Returns a ref that is `true` when hydration occurred — callers can use this
 * to trigger follow-up effects (e.g. auto-running the search).
 */
export function useHydrateFromUrl(): React.MutableRefObject<boolean> {
  const hydrateAddresses = useAppStore((s) => s.hydrateAddresses)
  const didHydrate = useRef(false)

  useEffect(() => {
    const params = new URLSearchParams(window.location.search)
    const entries = params.getAll('a')
    if (entries.length === 0) return

    const parsed = entries.flatMap((raw) => {
      const parts = raw.split('|')
      if (parts.length < 3) return []
      const [rawText, latStr, lngStr] = parts
      const lat = parseFloat(latStr)
      const lng = parseFloat(lngStr)
      if (isNaN(lat) || isNaN(lng)) return []
      return [{ raw: rawText, geocoded: { lat, lng } }]
    })

    if (parsed.length === 0) return

    hydrateAddresses(parsed)
    didHydrate.current = true
    window.history.replaceState({}, '', window.location.pathname)
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  return didHydrate
}
