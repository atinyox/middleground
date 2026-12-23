import { Marker, Popup } from 'react-map-gl/maplibre'
import { useState } from 'react'
import type { LatLng } from '../../types'

interface Props {
  position: LatLng
}

export function MidpointMarker({ position }: Props) {
  const [open, setOpen] = useState(false)

  return (
    <>
      <Marker
        longitude={position.lng}
        latitude={position.lat}
        style={{ zIndex: 4 }}
        onClick={(e) => {
          e.originalEvent.stopPropagation()
          setOpen((v) => !v)
        }}
      >
        <div title="Midpoint" className="h-5 w-5 rotate-45 cursor-pointer border-2 border-white bg-violet-500 shadow" />
      </Marker>
      {open && (
        <Popup longitude={position.lng} latitude={position.lat} offset={16} onClose={() => setOpen(false)}>
          <span className="text-sm font-medium text-purple-700">Midpoint</span>
        </Popup>
      )}
    </>
  )
}
