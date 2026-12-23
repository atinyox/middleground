import type { PlaceResult } from '../types'

/** Street and/or city. Google can't find "name, coordinates", so never use those here. */
function locality({ address, area }: PlaceResult): string {
  // An address without a comma is a street with no city
  if (address.includes(',')) return address
  return [address, area].filter(Boolean).join(', ')
}

const coords = ({ location }: PlaceResult) => `${location.lat.toFixed(5)},${location.lng.toFixed(5)}`

/** Plain links: these open Google Maps or Yelp and don't use a paid API. */
export function mapsUrl(place: PlaceResult): string {
  const where = locality(place)
  if (where) {
    return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${place.name}, ${where}`)}`
  }
  // No city known: search for the name with the map centered on the restaurant
  return `https://www.google.com/maps/search/${encodeURIComponent(place.name)}/@${coords(place)},17z`
}

export function yelpUrl(place: PlaceResult): string {
  const where = locality(place) || coords(place)
  return `https://www.yelp.com/search?find_desc=${encodeURIComponent(place.name)}&find_loc=${encodeURIComponent(where)}`
}
