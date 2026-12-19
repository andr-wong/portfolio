'use client'

import { useCallback, useEffect, useMemo, useRef, useState, type RefObject } from 'react'
import { createPortal } from 'react-dom'
import { photoAlt } from '@/lib/travel/atlas'
import type { Album, Photo, Stop, TravelData } from '@/lib/travel/types'
import { galleryHash, parseGalleryHash } from './galleryHash'
import PhotoFigure from './PhotoFigure'

const THUMB_SIZES = '(min-width: 900px) 240px, 33vw'
const TABBABLE = 'button:not([disabled])'

function stopPhotos(stop: Stop, data: TravelData): readonly Photo[] {
  const byId = new Map(data.photos.map((p) => [p.id, p]))
  return stop.photoIds.map((id) => byId.get(id)).filter((p): p is Photo => p !== undefined)
}

function Thumb({ photo, position, total, onOpen }: { photo: Photo; position: number; total: number; onOpen: () => void }) {
  const src = photo.sources[0]
  const alt = photoAlt(photo)
  return (
    <li>
      <button type="button" className="tv-thumb" aria-label={`Photo ${position} of ${total}: ${alt}`} onClick={onOpen}>
        {/* eslint-disable-next-line @next/next/no-img-element -- photos are pre-sized by the build script; the on-demand optimiser is deliberately not used */}
        <img
          src={src.url}
          srcSet={photo.sources.map((s) => `${s.url} ${s.width}w`).join(', ')}
          sizes={THUMB_SIZES}
          width={photo.width}
          height={photo.height}
          alt={alt}
          loading="lazy"
          decoding="async"
          style={{ backgroundImage: `url("${photo.placeholder}")`, aspectRatio: `${photo.width} / ${photo.height}` }}
        />
      </button>
    </li>
  )
}

/** Focus follows the view: close on open, back when a photo opens, its thumbnail when it closes. */
function usePanelFocus(
  index: number | null,
  refs: { dialog: RefObject<HTMLElement | null>; close: RefObject<HTMLElement | null>; back: RefObject<HTMLElement | null> },
) {
  const lastViewed = useRef<number | null>(null)
  const wasViewing = useRef(false)
  useEffect(() => {
    if (index !== null) {
      lastViewed.current = index
      // Only the grid -> photo step moves focus; stepping with Previous/Next keeps it on that button.
      if (!wasViewing.current) refs.back.current?.focus()
      wasViewing.current = true
      return
    }
    wasViewing.current = false
    const thumb = lastViewed.current === null ? null : refs.dialog.current?.querySelectorAll<HTMLElement>('.tv-thumb')[lastViewed.current]
    lastViewed.current = null
    ;(thumb ?? refs.close.current)?.focus()
  }, [index, refs])
}

/** Escape steps back (photo to grid, grid to closed), arrows step through photos, Tab stays inside. */
function usePanelKeys(index: number | null, total: number, onView: (index: number | null) => void, onClose: () => void, dialog: RefObject<HTMLElement | null>) {
  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        event.preventDefault()
        if (index === null) onClose()
        else onView(null)
      } else if (event.key === 'ArrowRight' && index !== null) {
        onView(Math.min(index + 1, total - 1))
      } else if (event.key === 'ArrowLeft' && index !== null) {
        onView(Math.max(index - 1, 0))
      } else if (event.key === 'Tab') {
        trapTab(event, dialog.current)
      }
    }
    document.addEventListener('keydown', onKeyDown)
    return () => document.removeEventListener('keydown', onKeyDown)
  }, [index, total, onView, onClose, dialog])
}

/** One photo large, with previous and next. */
function LargePhoto({ photo, index, total, onView }: { photo: Photo; index: number; total: number; onView: (index: number) => void }) {
  return (
    <div className="tv-large">
      <PhotoFigure key={photo.id} photo={photo} priority sizes="100vw" />
      <div className="tv-large-nav">
        <button type="button" aria-disabled={index === 0} onClick={() => onView(Math.max(index - 1, 0))}>
          Previous photo
        </button>
        <p aria-live="polite">{`Photo ${index + 1} of ${total}`}</p>
        <button type="button" aria-disabled={index === total - 1} onClick={() => onView(Math.min(index + 1, total - 1))}>
          Next photo
        </button>
      </div>
    </div>
  )
}

interface PanelProps {
  stop: Stop
  photos: readonly Photo[]
  index: number | null
  onView: (index: number | null) => void
  onClose: () => void
}

/** The dialog itself: a grid of every photo, or one photo large with previous and next. */
function Panel({ stop, photos, index, onView, onClose }: PanelProps) {
  const dialog = useRef<HTMLDivElement>(null)
  const close = useRef<HTMLButtonElement>(null)
  const back = useRef<HTMLButtonElement>(null)
  const refs = useMemo(() => ({ dialog, close, back }), [])
  const total = photos.length
  usePanelFocus(index, refs)
  usePanelKeys(index, total, onView, onClose, dialog)

  const photo = index === null ? null : photos[index]
  return (
    <div className="tv-gallery" role="dialog" aria-modal="true" aria-labelledby="tv-gallery-h" ref={dialog}>
      <header className="tv-gallery-bar">
        <h2 id="tv-gallery-h">All photos from {stop.name}</h2>
        {photo && (
          <button type="button" ref={back} onClick={() => onView(null)}>
            Back to all photos
          </button>
        )}
        <button type="button" ref={close} onClick={onClose}>
          Close gallery
        </button>
      </header>
      {photo && index !== null ? (
        <LargePhoto photo={photo} index={index} total={total} onView={onView} />
      ) : (
        <ul className="tv-grid">
          {photos.map((p, i) => (
            <Thumb key={p.id} photo={p} position={i + 1} total={total} onOpen={() => onView(i)} />
          ))}
        </ul>
      )}
    </div>
  )
}

function trapTab(event: KeyboardEvent, dialog: HTMLElement | null) {
  if (!dialog) return
  const items = [...dialog.querySelectorAll<HTMLElement>(TABBABLE)]
  if (items.length === 0) return
  const first = items[0]
  const last = items[items.length - 1]
  const active = document.activeElement
  if (!dialog.contains(active)) {
    event.preventDefault()
    first.focus()
  } else if (event.shiftKey && active === first) {
    event.preventDefault()
    last.focus()
  } else if (!event.shiftKey && active === last) {
    event.preventDefault()
    first.focus()
  }
}

/** Every element that shares a parent with the host or one of its ancestors, up to <body>. */
function pageAround(host: HTMLElement): HTMLElement[] {
  const others: HTMLElement[] = []
  for (let node: HTMLElement = host; node.parentElement; node = node.parentElement) {
    others.push(...([...node.parentElement.children].filter((el) => el !== node) as HTMLElement[]))
    if (node.parentElement === document.body) break
  }
  return others
}

/** While open, hides the rest of the page from the keyboard and screen readers and stops page scroll. */
function useModalPage(open: boolean, hostRef: RefObject<HTMLElement | null>) {
  useEffect(() => {
    if (!open || !hostRef.current) return
    const others = pageAround(hostRef.current)
    const previous = others.map((el) => el.hasAttribute('inert'))
    others.forEach((el) => el.setAttribute('inert', ''))
    const root = document.documentElement
    const overflow = root.style.overflow
    root.style.overflow = 'hidden'
    return () => {
      others.forEach((el, i) => {
        if (!previous[i]) el.removeAttribute('inert')
      })
      root.style.overflow = overflow
    }
  }, [open, hostRef])
}

/** The open stop and photo, kept in step with the URL hash and with clicks on any [data-gallery] button. */
function useGalleryState(album: Album, data: TravelData) {
  const [stopId, setStopId] = useState<string | null>(null)
  const [index, setIndex] = useState<number | null>(null)
  const opener = useRef<HTMLElement | null>(null)
  const restoreFocusTo = useRef<HTMLElement | null>(null)
  const stopIds = album.stopIds
  const stop = useMemo(() => data.stops.find((s) => s.id === stopId && stopIds.includes(s.id)), [data, stopId, stopIds])
  const photos = useMemo(() => (stop ? stopPhotos(stop, data) : []), [stop, data])

  const open = useCallback((id: string, from: HTMLElement | null) => {
    opener.current = from
    window.history.replaceState(window.history.state, '', `${window.location.pathname}${window.location.search}${galleryHash(id)}`)
    setIndex(null)
    setStopId(id)
  }, [])

  const close = useCallback(() => {
    window.history.replaceState(window.history.state, '', `${window.location.pathname}${window.location.search}`)
    // Focus is restored in an effect once the page is no longer inert; a browser ignores focus() on inert elements.
    restoreFocusTo.current = opener.current ?? document.querySelector<HTMLElement>(`[data-gallery="${CSS.escape(stopId ?? '')}"]`)
    opener.current = null
    setStopId(null)
    setIndex(null)
  }, [stopId])

  useHashSync(stopIds, setStopId, setIndex)
  useOpenButtons(stopIds, open)
  return { stop, photos, index, setIndex, close, restoreFocusTo }
}

function useHashSync(stopIds: readonly string[], setStopId: (id: string | null) => void, setIndex: (index: number | null) => void) {
  useEffect(() => {
    const syncFromHash = () => {
      setStopId(parseGalleryHash(window.location.hash, stopIds))
      setIndex(null)
    }
    syncFromHash()
    window.addEventListener('hashchange', syncFromHash)
    return () => window.removeEventListener('hashchange', syncFromHash)
  }, [stopIds, setStopId, setIndex])
}

function useOpenButtons(stopIds: readonly string[], open: (id: string, from: HTMLElement | null) => void) {
  useEffect(() => {
    function onClick(event: MouseEvent) {
      const button = event.target instanceof Element ? event.target.closest<HTMLElement>('[data-gallery]') : null
      const id = button?.dataset.gallery
      if (button && id && stopIds.includes(id)) open(id, button)
    }
    document.addEventListener('click', onClick)
    return () => document.removeEventListener('click', onClick)
  }, [open, stopIds])
}

/** Opens from any [data-gallery] button, or from #all-<stopId> in the URL. Renders nothing while closed. */
export default function Gallery({ album, data }: { album: Album; data: TravelData }) {
  const host = useRef<HTMLDivElement>(null)
  const { stop, photos, index, setIndex, close, restoreFocusTo: restoreFocusRef } = useGalleryState(album, data)
  const isOpen = stop !== undefined
  useModalPage(isOpen, host)

  // Declared after useModalPage so, in the commit that closes the dialog, its cleanup (removing inert) runs first.
  useEffect(() => {
    if (isOpen) return
    restoreFocusRef.current?.focus()
    restoreFocusRef.current = null
  }, [isOpen, restoreFocusRef])

  if (!stop) return null
  return createPortal(
    <div ref={host}>
      <Panel stop={stop} photos={photos} index={index} onView={setIndex} onClose={close} />
    </div>,
    document.querySelector('.tv') ?? document.body,
  )
}
