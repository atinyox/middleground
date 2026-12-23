import type { LatLng } from '../types'

export const MIN_ADDRESSES = 2
export const MAX_ADDRESSES = 6

// Restaurant search radius ladder (meters). The first step is kept small so
// dense cities don't download hundreds of places we'd never show.
export const RADIUS_STEPS: number[] = [1500, 5000, 25000]
export const NORMAL_RADIUS = 5000
export const MIN_RESULTS_FIRST_STEP = 10
export const MAX_RESULTS = 20

export const DEFAULT_MAP_CENTER: LatLng = { lat: 37.5, lng: -122.05 }
export const DEFAULT_MAP_ZOOM = 9
export const RESULT_MAP_ZOOM = 14

// Free OpenStreetMap-based services. None of these need an account or API key.
export const MAP_STYLE_URL = 'https://tiles.openfreemap.org/styles/liberty'
export const TILEJSON_URL = 'https://tiles.openfreemap.org/planet'
export const PHOTON_URL = 'https://photon.komoot.io'
// overpass-api.de discourages use as an app backend; this instance allows it.
export const OVERPASS_URL = 'https://overpass.private.coffee/api/interpreter'
