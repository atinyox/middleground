export interface LatLng {
  lat: number
  lng: number
}

export interface AddressEntry {
  id: string
  raw: string
  geocoded: LatLng | null
}

export interface PlaceResult {
  placeId: string
  name: string
  address: string
  location: LatLng
  cuisine?: string
}

export type SearchStatus = 'idle' | 'computing' | 'searching' | 'done' | 'error'

export interface SearchState {
  status: SearchStatus
  error?: string
  geographicMidpoint?: LatLng
  places: PlaceResult[]
  searchRadius: number
  usedFallback: boolean
}
