import { useState } from 'react'
import { Marker, Popup } from 'react-map-gl/maplibre'
import type { LatLng } from '../../types'

interface Props {
  id: string
  position: LatLng
  label: string
  canRemove: boolean
  onDragEnd: (id: string, latLng: LatLng) => void
  onRemove: (id: string) => void
}

export function AddressMarker({ id, position, label, canRemove, onDragEnd, onRemove }: Props) {
  const [infoOpen, setInfoOpen] = useState(false)

  return (
    <>
      <Marker
        longitude={position.lng}
        latitude={position.lat}
        draggable
        style={{ zIndex: 5 }}
        onClick={(e) => {
          e.originalEvent.stopPropagation()
          setInfoOpen((o) => !o)
        }}
        onDragStart={() => setInfoOpen(false)}
        onDragEnd={(e) => onDragEnd(id, { lat: e.lngLat.lat, lng: e.lngLat.lng })}
      >
        <div className="flex h-7 w-7 items-center justify-center rounded-full border-2 border-white bg-blue-500 text-xs font-bold text-white shadow">
          {label}
        </div>
      </Marker>
      {infoOpen && (
        <Popup longitude={position.lng} latitude={position.lat} offset={16} onClose={() => setInfoOpen(false)}>
          <div className="text-sm text-gray-700 flex flex-col gap-1 min-w-[80px]">
            <span className="font-semibold">Pin {label}</span>
            {canRemove && (
              <button
                onClick={() => { setInfoOpen(false); onRemove(id) }}
                className="text-red-500 hover:text-red-700 text-left text-xs"
              >
                Remove
              </button>
            )}
          </div>
        </Popup>
      )}
    </>
  )
}
