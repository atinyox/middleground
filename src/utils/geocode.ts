import type { LatLng } from '../types'
import { DEFAULT_MAP_CENTER, PHOTON_URL } from '../constants'
import { fetchOk } from './http'

export interface AddressSuggestion {
  label: string
  location: LatLng
}

interface PhotonFeature {
  geometry: { coordinates: [number, number] }
  properties: {
    name?: string
    housenumber?: string
    street?: string
    city?: string
    state?: string
    postcode?: string
  }
}

function toSuggestion(f: PhotonFeature): AddressSuggestion {
  const p = f.properties
  const street = [p.housenumber, p.street].filter(Boolean).join(' ')
  const region = [p.state, p.postcode].filter(Boolean).join(' ')
  const parts = [p.name, street, p.city, region].filter((s): s is string => !!s)
  const [lng, lat] = f.geometry.coordinates
  return { label: [...new Set(parts)].join(', '), location: { lat, lng } }
}

async function photon(path: string, params: Record<string, string>, signal?: AbortSignal) {
  const res = await fetchOk(`${PHOTON_URL}/${path}?${new URLSearchParams(params)}`, { signal })
  const data = (await res.json()) as { features?: PhotonFeature[] }
  return (data.features ?? []).map(toSuggestion).filter((s) => s.label)
}

/** Address suggestions as the user types, preferring places near `near`. */
export async function suggestAddresses(
  query: string,
  near: LatLng = DEFAULT_MAP_CENTER,
  signal?: AbortSignal
): Promise<AddressSuggestion[]> {
  const results = await photon(
    'api',
    { q: query, limit: '5', lang: 'en', lat: near.lat.toFixed(2), lon: near.lng.toFixed(2) },
    signal
  )
  return results.filter((r, i) => results.findIndex((o) => o.label === r.label) === i)
}

/** Nearest address to a point, or its coordinates if the lookup fails. */
export async function reverseGeocode({ lat, lng }: LatLng): Promise<string> {
  try {
    const [hit] = await photon('reverse', { lat: String(lat), lon: String(lng), limit: '1', lang: 'en' })
    if (hit) return hit.label
  } catch {
    // Fall through: the pin's position is what matters for the search
  }
  return `${lat.toFixed(5)}, ${lng.toFixed(5)}`
}
