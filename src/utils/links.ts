import type { PlaceResult } from '../types'

const where = ({ address, location }: PlaceResult) =>
  address || `${location.lat.toFixed(5)},${location.lng.toFixed(5)}`

/** Plain links: these open Google Maps or Yelp and don't use a paid API. */
export function mapsUrl(place: PlaceResult): string {
  const query = encodeURIComponent(`${place.name}, ${where(place)}`)
  return `https://www.google.com/maps/search/?api=1&query=${query}`
}

export function yelpUrl(place: PlaceResult): string {
  return `https://www.yelp.com/search?find_desc=${encodeURIComponent(place.name)}&find_loc=${encodeURIComponent(where(place))}`
}
