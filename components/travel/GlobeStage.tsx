'use client'

import Link from 'next/link'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { ZOOM, type Camera } from '@/lib/travel/timeline'
import type { TravelData } from '@/lib/travel/types'
import { countryName } from './format'
import { albumsForCountry, globeView } from './globeView'
import type { CreateMapPort } from './map/MapPort'
import type { MapSupportEnv } from './map/support'
import { useMapPort } from './map/useMapPort'

const albumElementAt = (target: EventTarget | null): HTMLElement | null =>
  target instanceof Element ? target.closest<HTMLElement>('[data-album]') : null

const albumSlugAt = (target: EventTarget | null): string | null =>
  target instanceof Element ? (target.closest<HTMLElement>('[data-album]')?.dataset.album ?? null) : null

/**
 * Wraps the server-rendered page. While the map is pending or off it adds only inert
 * wrappers, so the page is the plain document. When on, a live globe sits behind the
 * content; hovering or focusing an album link (found by its data-album attribute)
 * lights that album's countries and route.
 */
export default function GlobeStage({
  data,
  children,
  createPort,
  readEnv,
}: {
  data: TravelData
  children: ReactNode
  createPort?: CreateMapPort
  /** For tests, which must supply what jsdom lacks. */
  readEnv?: () => MapSupportEnv
}) {
  const mapRef = useRef<HTMLDivElement>(null)
  const camera: Camera = { center: data.home.coord, zoom: ZOOM.globe, pitch: 0, bearing: 0 }
  const { status, port } = useMapPort(mapRef, createPort, readEnv, camera)
  const [highlight, setHighlight] = useState<string | null>(null)
  const [country, setCountry] = useState<string | null>(null)

  useEffect(() => {
    if (!port) return
    port.setCamera({ center: data.home.coord, zoom: ZOOM.globe, pitch: 0, bearing: 0 })
    port.setSpin(true)
    return port.onCountryClick(setCountry)
  }, [port, data])

  useEffect(() => {
    port?.setView(globeView(data, highlight))
  }, [port, data, highlight])

  const on = status === 'on'
  const albums = country ? albumsForCountry(data, country) : []
  const wrapperRef = useRef<HTMLDivElement>(null)
  // Leaving one child of an album link for another child of the same link is not leaving it.
  const clearHighlight = (e: { target: EventTarget | null; relatedTarget: EventTarget | null }) => {
    const from = albumElementAt(e.target)
    if (on && !(from && from === albumElementAt(e.relatedTarget))) setHighlight(null)
  }
  const dismissCountry = () => {
    setCountry(null)
    wrapperRef.current?.querySelector<HTMLElement>('a[data-album]')?.focus()
  }

  return (
    <div
      ref={wrapperRef}
      className="tv-globe"
      data-map={status}
      onFocus={(e) => on && setHighlight(albumSlugAt(e.target))}
      onBlur={clearHighlight}
      onMouseOver={(e) => on && setHighlight(albumSlugAt(e.target))}
      onMouseOut={clearHighlight}
    >
      {/* Positioned here; the adapter builds its map in an element of its own inside the plain inner one. It hides the canvas, not the attribution. */}
      <div className="tv-globe-map">
        <div ref={mapRef} className="tv-map-inner" />
      </div>
      {on && <div className="tv-globe-scrim" aria-hidden="true" />}
      {children}
      {on && (
        <div
          className="tv-country"
          aria-live="polite"
          onKeyDown={(e) => e.key === 'Escape' && country && dismissCountry()}
        >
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
              <button type="button" onClick={dismissCountry}>
                Close
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
