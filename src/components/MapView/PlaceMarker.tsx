import { Marker, Popup } from 'react-map-gl/maplibre'
import { useAppStore } from '../../store/appStore'
import { mapsUrl } from '../../utils/links'
import type { PlaceResult } from '../../types'

interface Props {
  place: PlaceResult
}

export function PlaceMarker({ place }: Props) {
  const { selectedPlaceId, setSelectedPlaceId } = useAppStore()
  const isSelected = selectedPlaceId === place.placeId
  const { lat, lng } = place.location

  return (
    <>
      <Marker
        longitude={lng}
        latitude={lat}
        anchor="bottom"
        style={{ zIndex: isSelected ? 10 : 1 }}
        onClick={(e) => {
          e.originalEvent.stopPropagation()
          setSelectedPlaceId(isSelected ? null : place.placeId)
        }}
      >
        <svg
          viewBox="0 0 24 32"
          className={`cursor-pointer drop-shadow ${isSelected ? 'h-10 w-[30px]' : 'h-8 w-6'}`}
          role="img"
          aria-label={place.name}
        >
          <path
            d="M12 0C5.4 0 0 5.4 0 12c0 9 12 20 12 20s12-11 12-20C24 5.4 18.6 0 12 0z"
            fill={isSelected ? '#B91C1C' : '#EF4444'}
          />
          <circle cx="12" cy="12" r="4.5" fill="white" />
        </svg>
      </Marker>
      {isSelected && (
        <Popup
          longitude={lng}
          latitude={lat}
          anchor="bottom"
          offset={42}
          closeOnClick={false}
          onClose={() => setSelectedPlaceId(null)}
          style={{ zIndex: 11 }}
        >
          <div className="max-w-[200px] pr-3">
            <p className="font-semibold text-sm text-gray-900">{place.name}</p>
            {place.cuisine && <p className="text-xs capitalize text-gray-500 mt-0.5">{place.cuisine}</p>}
            {place.address && <p className="text-xs text-gray-500 mt-0.5">{place.address}</p>}
            <a
              href={mapsUrl(place)}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-1 inline-block text-xs text-blue-600 hover:underline"
            >
              Open in Google Maps
            </a>
          </div>
        </Popup>
      )}
    </>
  )
}
