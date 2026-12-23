import { VectorTile } from '@mapbox/vector-tile'
import { PbfReader } from 'pbf'
import type { LatLng, PlaceResult } from '../types'
import {
  MAX_RESULTS,
  MIN_RESULTS_FIRST_STEP,
  NORMAL_RADIUS,
  OVERPASS_URL,
  RADIUS_STEPS,
  TILEJSON_URL,
} from '../constants'
import { haversineDistance } from './geo'
import { lookupArea } from './geocode'
import { fetchOk } from './http'

export interface PlacesSearchResult {
  places: PlaceResult[]
  searchRadius: number
  usedFallback: boolean
}

const BOBA_NAME = 'boba|bubble tea|milk tea'

// Places OpenStreetMap tags as restaurants that aren't somewhere to meet for a meal
const NOT_A_RESTAURANT = /do(ugh)?nuts?\b|dining (commons|hall)|cafeteria|food court|catering|banquet/i

function nearest(places: PlaceResult[], midpoint: LatLng): PlaceResult[] {
  return places
    .map((place) => ({ place, d: haversineDistance(midpoint, place.location) }))
    .sort((a, b) => a.d - b.d)
    .slice(0, MAX_RESULTS)
    .map(({ place }) => place)
}

// ── Main source: Overpass (live OpenStreetMap data) ─────────────────────────

interface OverpassElement {
  type: string
  id: number
  lat?: number
  lon?: number
  center?: { lat: number; lon: number }
  tags?: Record<string, string>
}

function overpassQuery({ lat, lng }: LatLng, radius: number, bobaMode: boolean): string {
  const around = `nwr(around:${radius},${lat.toFixed(5)},${lng.toFixed(5)})`
  const food = '[amenity~"^(restaurant|fast_food|cafe)$"]'
  const filters = bobaMode
    ? [`${food}[cuisine~"bubble_tea"][name]`, `${food}[name~"${BOBA_NAME}",i]`, '[shop="bubble_tea"][name]']
    : ['[amenity="restaurant"][name]']
  return `[out:json][timeout:10];(${filters.map((f) => `${around}${f};`).join('')});out center tags;`
}

function fromOverpass(el: OverpassElement): PlaceResult | null {
  const lat = el.lat ?? el.center?.lat
  const lng = el.lon ?? el.center?.lon
  const t = el.tags
  if (lat === undefined || lng === undefined || !t?.name) return null
  const street = [t['addr:housenumber'], t['addr:street']].filter(Boolean).join(' ')
  return {
    placeId: `${el.type}/${el.id}`,
    name: t.name,
    address: [street, t['addr:city']].filter(Boolean).join(', '),
    location: { lat, lng },
    cuisine: t.cuisine?.split(';').map((c) => c.trim().replace(/_/g, ' ')).slice(0, 2).join(', '),
  }
}

async function searchOverpass(midpoint: LatLng, bobaMode: boolean): Promise<PlacesSearchResult> {
  let places: PlaceResult[] = []
  let radius = RADIUS_STEPS[0]
  for (radius of RADIUS_STEPS) {
    const res = await fetchOk(OVERPASS_URL, {
      method: 'POST',
      body: new URLSearchParams({ data: overpassQuery(midpoint, radius, bobaMode) }),
      timeoutMs: 8000,
    })
    const data = (await res.json()) as { elements: OverpassElement[]; remark?: string }
    // Overpass reports its own timeouts as HTTP 200 with a "remark"
    if (data.remark?.includes('error')) throw new Error(data.remark)
    places = data.elements.map(fromOverpass).filter(
      (p): p is PlaceResult => p !== null && (bobaMode || !NOT_A_RESTAURANT.test(p.name))
    )
    if (places.length >= (radius === RADIUS_STEPS[0] ? MIN_RESULTS_FIRST_STEP : 1)) break
  }
  return {
    places: nearest(places, midpoint),
    searchRadius: radius,
    usedFallback: radius > NORMAL_RADIUS,
  }
}

// ── Backup source: restaurants embedded in the map tiles ────────────────────
// Fewer details (no address or cuisine), but served by the same host as the map.

const TILE_ZOOM = 14
const TILE_RINGS = [1, 2, 3]

async function searchTiles(midpoint: LatLng, bobaMode: boolean): Promise<PlacesSearchResult> {
  const tileJson = (await (await fetchOk(TILEJSON_URL)).json()) as { tiles: string[] }
  const n = 2 ** TILE_ZOOM
  const latRad = (midpoint.lat * Math.PI) / 180
  const cx = Math.floor(((midpoint.lng + 180) / 360) * n)
  const cy = Math.floor(((1 - Math.asinh(Math.tan(latRad)) / Math.PI) / 2) * n)
  const tileMeters = (40075016 * Math.cos(latRad)) / n
  const boba = new RegExp(BOBA_NAME, 'i')

  const found = new Map<string, PlaceResult>()

  const loadTile = async (tx: number, y: number) => {
    if (y < 0 || y >= n) return
    const x = ((tx % n) + n) % n
    const url = tileJson.tiles[0]
      .replace('{z}', String(TILE_ZOOM))
      .replace('{x}', String(x))
      .replace('{y}', String(y))
    const layer = new VectorTile(new PbfReader(await (await fetchOk(url)).arrayBuffer())).layers.poi
    for (let i = 0; i < (layer?.length ?? 0); i++) {
      const feature = layer.feature(i)
      const { name, subclass } = feature.properties
      if (typeof name !== 'string') continue
      const matches = bobaMode
        ? subclass === 'bubble_tea' ||
          (['restaurant', 'fast_food', 'cafe'].includes(String(subclass)) && boba.test(name))
        : subclass === 'restaurant' && !NOT_A_RESTAURANT.test(name)
      if (!matches) continue
      const geometry = feature.toGeoJSON(x, y, TILE_ZOOM).geometry
      if (geometry.type !== 'Point') continue
      const [lng, lat] = geometry.coordinates
      // Tiles overlap slightly at the edges, so key by name and position
      const key = `tile/${name}/${lat.toFixed(4)}/${lng.toFixed(4)}`
      found.set(key, { placeId: key, name, address: '', location: { lat, lng } })
    }
  }

  let radius = 0
  for (const ring of TILE_RINGS) {
    const jobs: Promise<void>[] = []
    for (let dx = -ring; dx <= ring; dx++) {
      for (let dy = -ring; dy <= ring; dy++) {
        const isNew = ring === TILE_RINGS[0] || Math.max(Math.abs(dx), Math.abs(dy)) === ring
        if (isNew) jobs.push(loadTile(cx + dx, cy + dy))
      }
    }
    await Promise.all(jobs)
    radius = Math.round(ring * tileMeters)
    if (found.size >= MIN_RESULTS_FIRST_STEP) break
  }

  return { places: nearest([...found.values()], midpoint), searchRadius: radius, usedFallback: false }
}

async function searchWithBackup(midpoint: LatLng, bobaMode = false): Promise<PlacesSearchResult> {
  try {
    return await searchOverpass(midpoint, bobaMode)
  } catch (err) {
    console.warn('Overpass search failed, using map tiles instead:', err)
  }
  try {
    return await searchTiles(midpoint, bobaMode)
  } catch (err) {
    console.warn('Map tile search failed:', err)
    throw new Error('Restaurant search is busy right now. Please try again in a minute.')
  }
}

/** Find restaurants (or boba shops) nearest the midpoint. */
export async function searchPlaces(midpoint: LatLng, bobaMode = false): Promise<PlacesSearchResult> {
  const [result, area] = await Promise.all([
    searchWithBackup(midpoint, bobaMode),
    lookupArea(midpoint),
  ])
  return { ...result, places: result.places.map((p) => ({ ...p, area })) }
}
