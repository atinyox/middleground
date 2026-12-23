import { useAppStore } from '../../store/appStore'
import type { PlaceResult } from '../../types'
import { haversineDistance, formatDistance } from '../../utils/geo'
import { mapsUrl, yelpUrl } from '../../utils/links'
import { RESULT_MAP_ZOOM } from '../../constants'

interface Props {
  place: PlaceResult
}

export function PlaceCard({ place }: Props) {
  const { selectedPlaceId, setSelectedPlaceId, mapRef, searchState } = useAppStore()
  const isSelected = selectedPlaceId === place.placeId
  const midpoint = searchState.geographicMidpoint
  const distMeters = midpoint ? haversineDistance(midpoint, place.location) : null

  const handleClick = () => {
    setSelectedPlaceId(isSelected ? null : place.placeId)
    mapRef?.easeTo({ center: place.location, zoom: Math.max(mapRef.getZoom(), RESULT_MAP_ZOOM) })
  }

  return (
    <div
      role="button"
      tabIndex={0}
      onClick={handleClick}
      onKeyDown={(e) => e.key === 'Enter' && e.target === e.currentTarget && handleClick()}
      className={`w-full text-left rounded-lg border p-3 transition-all cursor-pointer
        ${isSelected
          ? 'border-blue-400 bg-blue-50 shadow-sm'
          : 'border-gray-200 bg-white hover:border-gray-300 hover:shadow-sm'
        }`}
    >
      <p className="font-medium text-sm text-gray-900 truncate">{place.name}</p>
      {place.address && <p className="text-xs text-gray-500 truncate mt-0.5">{place.address}</p>}
      <div className="flex items-center gap-2 mt-1 flex-wrap text-xs text-gray-400">
        {place.cuisine && <span className="capitalize text-gray-500">{place.cuisine}</span>}
        {distMeters !== null && <span>{formatDistance(distMeters)} from midpoint</span>}
      </div>
      <div className="flex gap-4 mt-1.5">
        <a
          href={mapsUrl(place)}
          target="_blank"
          rel="noopener noreferrer"
          onClick={(e) => e.stopPropagation()}
          className="text-xs text-blue-600 hover:underline"
        >
          Maps
        </a>
        <a
          href={yelpUrl(place)}
          target="_blank"
          rel="noopener noreferrer"
          onClick={(e) => e.stopPropagation()}
          className="text-xs text-red-500 hover:underline"
        >
          Yelp
        </a>
      </div>
    </div>
  )
}
