'use client'

import Link from 'next/link'
import { useEffect, useRef, useState, type ReactNode, type RefObject } from 'react'
import { ZOOM, type Camera } from '@/lib/travel/timeline'
import type { Album, TravelData } from '@/lib/travel/types'
import { countryName } from './format'
import { albumsForCountry, globeView } from './globeView'
import type { CreateMapPort, MapPort } from './map/MapPort'
import type { MapSupportEnv } from './map/support'
import { useMapPort } from './map/useMapPort'

const albumElementAt = (target: EventTarget | null): HTMLElement | null =>
  target instanceof Element ? target.closest<HTMLElement>('[data-album]') : null

const albumSlugAt = (target: EventTarget | null): string | null =>
  target instanceof Element ? (target.closest<HTMLElement>('[data-album]')?.dataset.album ?? null) : null

/** The whole globe, centred on home. */
const globeCamera = (data: TravelData): Camera => ({ center: data.home.coord, zoom: ZOOM.globe, pitch: 0, bearing: 0 })

type PointerOrFocus = { target: EventTarget | null; relatedTarget: EventTarget | null }

/** Once on: the globe spins over home, shows the highlighted album, and reports clicked countries. */
function useGlobe(port: MapPort | null, data: TravelData, highlight: string | null, onCountry: (iso: string) => void) {
  useEffect(() => {
    if (!port) return
    port.setCamera(globeCamera(data))
    port.setSpin(true)
    return port.onCountryClick(onCountry)
  }, [port, data, onCountry])

  useEffect(() => {
    port?.setView(globeView(data, highlight))
  }, [port, data, highlight])
}

/** Which album link is hovered or focused, while the map is on. */
function useAlbumHighlight(on: boolean) {
  const [highlight, setHighlight] = useState<string | null>(null)
  const show = (e: { target: EventTarget | null }) => on && setHighlight(albumSlugAt(e.target))
  // Leaving one child of an album link for another child of the same link is not leaving it.
  const clear = (e: PointerOrFocus) => {
    const from = albumElementAt(e.target)
    if (on && !(from && from === albumElementAt(e.relatedTarget))) setHighlight(null)
  }
  return { highlight, handlers: { onFocus: show, onMouseOver: show, onBlur: clear, onMouseOut: clear } }
}

interface CountryPanelProps {
  country: string | null
  albums: readonly Album[]
  onDismiss: () => void
}

/** The albums of a clicked country, in a polite live region that is always in the DOM while on. */
function CountryPanel({ country, albums, onDismiss }: CountryPanelProps) {
  return (
    <div className="tv-country" aria-live="polite" onKeyDown={(e) => e.key === 'Escape' && country && onDismiss()}>
      {albums.length > 0 && country && (
        <div className="tv-country-box">
          <p className="tv-meta">Albums with {countryName(country)}</p>
          <ul>
            {albums.map((album) => (
              <li key={album.slug}>
                <Link href={`/travel/${album.slug}`}>Play {album.title}</Link>
              </li>
            ))}
          </ul>
          <button type="button" onClick={onDismiss}>
            Close
          </button>
        </div>
      )}
    </div>
  )
}

/** The clicked country, and dismissing it back to the first album link. */
function useCountry(wrapperRef: RefObject<HTMLElement | null>) {
  const [country, setCountry] = useState<string | null>(null)
  const dismiss = () => {
    setCountry(null)
    wrapperRef.current?.querySelector<HTMLElement>('a[data-album]')?.focus()
  }
  return { country, setCountry, dismiss }
}

interface GlobeStageProps {
  data: TravelData
  children: ReactNode
  createPort?: CreateMapPort
  /** For tests, which must supply what jsdom lacks. */
  readEnv?: () => MapSupportEnv
}

/**
 * Wraps the server-rendered page. While the map is pending or off it adds only inert
 * wrappers, so the page is the plain document. When on, a live globe sits behind the
 * content; hovering or focusing an album link (found by its data-album attribute)
 * lights that album's countries and route.
 */
export default function GlobeStage({ data, children, createPort, readEnv }: GlobeStageProps) {
  const mapRef = useRef<HTMLDivElement>(null)
  const wrapperRef = useRef<HTMLDivElement>(null)
  const { status, port } = useMapPort(mapRef, createPort, readEnv, globeCamera(data))
  const on = status === 'on'
  const { highlight, handlers } = useAlbumHighlight(on)
  const { country, setCountry, dismiss } = useCountry(wrapperRef)
  useGlobe(port, data, highlight, setCountry)

  return (
    <div ref={wrapperRef} className="tv-globe" data-map={status} {...handlers}>
      {/* Positioned here; the adapter builds its map in an element of its own inside the plain inner one. It hides the canvas, not the attribution. */}
      <div className="tv-globe-map">
        <div ref={mapRef} className="tv-map-inner" />
      </div>
      {on && <div className="tv-globe-scrim" aria-hidden="true" />}
      {children}
      {on && <CountryPanel country={country} albums={country ? albumsForCountry(data, country) : []} onDismiss={dismiss} />}
    </div>
  )
}
