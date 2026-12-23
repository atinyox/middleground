import { useCallback, useEffect, useRef, useState } from 'react'
import { LngLatBounds, type Map as MapLibreMap } from 'maplibre-gl'
import { Map, Marker, NavigationControl } from 'react-map-gl/maplibre'
import 'maplibre-gl/dist/maplibre-gl.css'
import { useAppStore } from '../../store/appStore'
import { DEFAULT_MAP_CENTER, DEFAULT_MAP_ZOOM, MAP_STYLE_URL, MIN_ADDRESSES, RESULT_MAP_ZOOM } from '../../constants'
import { AddressMarker } from './AddressMarker'
import { MidpointMarker } from './MidpointMarker'
import { PlaceMarker } from './PlaceMarker'
import { reverseGeocode } from '../../utils/geocode'
import { useMidpointSearch } from '../../hooks/useMidpointSearch'
import type { LatLng } from '../../types'

function fit(map: MapLibreMap, bounds: LngLatBounds) {
  if (!bounds.isEmpty()) map.fitBounds(bounds, { padding: 60, maxZoom: RESULT_MAP_ZOOM })
}

function eventToLatLng(map: MapLibreMap, e: React.DragEvent<HTMLDivElement>): LatLng {
  const rect = e.currentTarget.getBoundingClientRect()
  const { lat, lng } = map.unproject([e.clientX - rect.left, e.clientY - rect.top])
  return { lat, lng }
}

export function MapView() {
  const { addresses, searchState, setMapRef, mapRef, updateAddress, removeAddress, draggingPinId, setDraggingPinId } = useAppStore()
  const { runSearch } = useMidpointSearch()
  const didInitialFit = useRef(false)
  const [dropPreview, setDropPreview] = useState<LatLng | null>(null)

  // On initial load: if addresses were pre-populated from a shared URL, zoom to fit them.
  // Runs only once when mapRef is first available — not on every address change.
  useEffect(() => {
    if (didInitialFit.current || !mapRef || searchState.status !== 'idle') return
    const geocoded = addresses.filter((a) => a.geocoded).map((a) => a.geocoded!)
    if (geocoded.length === 0) return
    const bounds = new LngLatBounds()
    geocoded.forEach((loc) => bounds.extend(loc))
    fit(mapRef, bounds)
    didInitialFit.current = true
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mapRef])

  // Fit bounds to all visible points whenever results arrive or change
  useEffect(() => {
    if (!mapRef || searchState.status !== 'done') return

    const bounds = new LngLatBounds()

    for (const a of addresses) {
      if (a.geocoded) {
        bounds.extend(a.geocoded)
      }
    }
    if (searchState.geographicMidpoint) {
      bounds.extend(searchState.geographicMidpoint)
    }
    for (const p of searchState.places) {
      bounds.extend(p.location)
    }

    fit(mapRef, bounds)
  }, [searchState, addresses, mapRef])

  const autoSearch = useCallback(() => {
    const current = useAppStore.getState().addresses
    if (current.filter((a) => a.geocoded).length >= MIN_ADDRESSES) {
      runSearch()
    }
  }, [runSearch])

  const handleDragOver = useCallback((e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault()
    if (!mapRef) return
    setDropPreview(eventToLatLng(mapRef, e))
  }, [mapRef])

  const handleDrop = useCallback(async (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault()
    setDraggingPinId(null)
    setDropPreview(null)
    const id = e.dataTransfer.getData('addressId')
    if (!id || !mapRef) return
    const latLng = eventToLatLng(mapRef, e)
    updateAddress(id, 'Placing pin\u2026', latLng)
    const address = await reverseGeocode(latLng)
    updateAddress(id, address, latLng)
    autoSearch()
  }, [mapRef, updateAddress, setDraggingPinId, autoSearch])

  const handleMarkerDragEnd = useCallback(async (id: string, latLng: { lat: number; lng: number }) => {
    updateAddress(id, 'Placing pin\u2026', latLng)
    const address = await reverseGeocode(latLng)
    updateAddress(id, address, latLng)
    autoSearch()
  }, [updateAddress, autoSearch])

  const isDragging = draggingPinId !== null
  const canRemove = addresses.length > MIN_ADDRESSES

  // Find the label for the ghost marker (index of the address being dragged)
  const draggingIndex = draggingPinId ? addresses.findIndex((a) => a.id === draggingPinId) : -1
  const ghostLabel = draggingIndex >= 0 ? String(draggingIndex + 1) : ''

  return (
    <div className="relative w-full h-full">
      {isDragging && (
        <div
          className="absolute inset-0 z-10 bg-blue-400/20 ring-4 ring-inset ring-blue-400/60"
          onDragOver={handleDragOver}
          onDrop={handleDrop}
          onDragLeave={() => setDropPreview(null)}
        />
      )}
      <Map
        initialViewState={{
          longitude: DEFAULT_MAP_CENTER.lng,
          latitude: DEFAULT_MAP_CENTER.lat,
          zoom: DEFAULT_MAP_ZOOM,
        }}
        mapStyle={MAP_STYLE_URL}
        dragRotate={false}
        touchPitch={false}
        onLoad={(e) => {
          e.target.touchZoomRotate.disableRotation()
          setMapRef(e.target)
        }}
      >
        <NavigationControl position="top-right" showCompass={false} />

        {addresses.map((a, i) =>
          a.geocoded ? (
            <AddressMarker
              key={a.id}
              id={a.id}
              position={a.geocoded}
              label={String(i + 1)}
              canRemove={canRemove}
              onDragEnd={handleMarkerDragEnd}
              onRemove={removeAddress}
            />
          ) : null
        )}

        {/* Ghost marker showing where the pin will land */}
        {dropPreview && ghostLabel && (
          <Marker longitude={dropPreview.lng} latitude={dropPreview.lat} style={{ zIndex: 20 }}>
            <div className="flex h-7 w-7 items-center justify-center rounded-full border-2 border-white bg-blue-500 text-xs font-bold text-white opacity-60">
              {ghostLabel}
            </div>
          </Marker>
        )}

        {searchState.geographicMidpoint && (
          <MidpointMarker position={searchState.geographicMidpoint} />
        )}

        {searchState.places.map((p) => (
          <PlaceMarker key={p.placeId} place={p} />
        ))}
      </Map>
    </div>
  )
}
