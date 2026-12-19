'use client'

import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type FocusEvent,
  type ReactNode,
  type RefObject,
} from 'react'
import { buildTimeline, OPEN_RAMP, storyStateAt, type StoryState, type Timeline } from '@/lib/travel/timeline'
import type { Album, TravelData } from '@/lib/travel/types'
import type { CreateMapPort, MapPort } from './map/MapPort'
import type { MapSupportEnv } from './map/support'
import { useMapPort, type MapStatus } from './map/useMapPort'
import PhotoReveal, { revealStyle, type Viewport } from './PhotoReveal'
import { storyMapView } from './storyView'
import { subscribeScrollProgress } from './useScrollProgress'

/** The few things that change what React renders. Everything else is written per frame. */
interface Scene {
  readonly photoId: string | null
  readonly stopId: string | null
  readonly corner: boolean
}

const NO_SCENE: Scene = { photoId: null, stopId: null, corner: false }
const sameScene = (a: Scene, b: Scene): boolean => a.photoId === b.photoId && a.stopId === b.stopId && a.corner === b.corner

/** How dark the map gets under a fully open photo. */
const MAP_DIM = 0.7
/** Share of the opening over which the map dims. */
const DIM_RAMP = 0.3
/** Lands a keyboard jump just past the point where the photo is fully open. */
const OPEN_NUDGE = 0.05

const clamp01 = (n: number): number => Math.min(1, Math.max(0, n))

function stageViewport(stage: HTMLElement | null): Viewport {
  return { width: stage?.clientWidth || window.innerWidth, height: stage?.clientHeight || window.innerHeight }
}

/** Document scroll position where the stop's first photo is fully open; null if the story never pauses there. */
function scrollTopForStop(timeline: Timeline, stopId: string, track: HTMLElement, viewportHeight: number): number | null {
  const seg = timeline.segments.find((s) => s.kind === 'photo' && s.stopId === stopId)
  if (!seg) return null
  const progress = seg.start + (seg.end - seg.start) * (OPEN_RAMP + OPEN_NUDGE)
  const rect = track.getBoundingClientRect()
  return rect.top + window.scrollY + progress * Math.max(0, rect.height - viewportHeight)
}

/**
 * Ties the map and the reveal to scroll. Per frame: work out the story state, move the
 * camera, update the view, and write the reveal's transform and the map's dim straight
 * to the DOM. React only re-renders when the scene (photo, stop, corner) changes.
 */
function useStoryFrames(album: Album, data: TravelData, port: MapPort | null, timeline: Timeline) {
  const track = useRef<HTMLDivElement>(null)
  const stage = useRef<HTMLDivElement>(null)
  const scrim = useRef<HTMLDivElement>(null)
  const lens = useRef<HTMLDivElement>(null)
  const [scene, setScene] = useState<Scene>(NO_SCENE)
  const latest = useRef<StoryState | null>(null)
  /** The stop the visitor is at or heading to; null in the intro. */
  const lastStopId = useRef<string | null>(null)
  const stops = useMemo(() => new Map(data.stops.map((s) => [s.id, s])), [data])

  const paint = useCallback(
    (state: StoryState) => {
      if (scrim.current) scrim.current.style.opacity = String(MAP_DIM * clamp01(state.open / DIM_RAMP))
      // The photo opens from its stop's dot, where the map draws it.
      const stop = state.photoId && state.stopId ? stops.get(state.stopId) : undefined
      if (!port || !lens.current || !stop) return
      const style = revealStyle(port.project(stop.center), stageViewport(stage.current), state.open)
      lens.current.style.transform = style.transform
      lens.current.style.opacity = style.opacity
    },
    [port, stops],
  )

  const onProgress = useCallback(
    (progress: number) => {
      if (!port) return
      const state = storyStateAt(timeline, progress)
      latest.current = state
      lastStopId.current = state.kind === 'intro' ? null : (state.stopId ?? lastStopId.current)
      port.setCamera(state.camera)
      port.setView(storyMapView(album, data, state))
      paint(state)
      const next: Scene = { photoId: state.photoId, stopId: state.stopId, corner: state.mapMode === 'corner' }
      setScene((prev) => (sameScene(prev, next) ? prev : next))
    },
    [album, data, port, timeline, paint],
  )

  useEffect(() => {
    const element = track.current
    if (!port || !element) return
    return subscribeScrollProgress(element, onProgress, () => stageViewport(stage.current).height)
  }, [port, onProgress])

  // A reveal that has just mounted is painted before the browser first shows it.
  useLayoutEffect(() => {
    if (latest.current) paint(latest.current)
  }, [scene, paint])

  return { scene, latest, lastStopId, refs: { track, stage, scrim, lens } }
}

/** If the map fails after being on, put the visitor at the stop they were watching, in the plain document. */
function useReturnToDocument(status: MapStatus, lastStopId: RefObject<string | null>, wrapper: RefObject<HTMLElement | null>) {
  const wasOn = useRef(false)

  useLayoutEffect(() => {
    if (status === 'on') {
      wasOn.current = true
      return
    }
    if (!wasOn.current) return
    wasOn.current = false
    const id = lastStopId.current
    const target = id ? document.getElementById(`stop-${id}`) : wrapper.current
    target?.scrollIntoView()
  }, [status, lastStopId, wrapper])
}

/**
 * Wraps the server-rendered StoryDocument. While the map is pending or off the page is that
 * document, untouched. When on, a sticky stage holds the map and one photo, and scrolling the
 * track moves through the story; the document's stop sections stay in the page for assistive
 * technology, visually hidden by CSS. The stage's duplicate photo and dimming are hidden from
 * assistive technology; the map is not, so its attribution stays usable (the adapter hides the canvas).
 */
export default function StoryStage({
  album,
  data,
  children,
  createPort,
  readEnv,
}: {
  album: Album
  data: TravelData
  children: ReactNode
  createPort?: CreateMapPort
  /** For tests, which must supply what jsdom lacks. */
  readEnv?: () => MapSupportEnv
}) {
  const wrapperRef = useRef<HTMLDivElement>(null)
  const mapRef = useRef<HTMLDivElement>(null)
  const { status, port } = useMapPort(mapRef, createPort, readEnv)
  const timeline = useMemo(() => buildTimeline(album, data), [album, data])
  const on = status === 'on' && port !== null
  const { scene, latest, lastStopId, refs } = useStoryFrames(album, data, on ? port : null, timeline)
  const { track, stage, scrim, lens } = refs
  useReturnToDocument(status, lastStopId, wrapperRef)

  // Keyboard focus on a stop's (visually hidden) "See all" button brings that stop on screen.
  const onFocus = (event: FocusEvent<HTMLDivElement>) => {
    const target = event.target
    if (!on || !track.current || stage.current?.contains(target)) return
    const id = target.closest<HTMLElement>('[data-gallery]')?.dataset.gallery
    const now = latest.current
    if (!id || (now?.kind === 'photo' && now.stopId === id)) return
    const top = scrollTopForStop(timeline, id, track.current, stageViewport(stage.current).height)
    if (top !== null) window.scrollTo({ top, behavior: 'instant' })
  }

  const photo = scene.photoId ? data.photos.find((p) => p.id === scene.photoId) : undefined
  const stop = scene.stopId ? data.stops.find((s) => s.id === scene.stopId) : undefined

  return (
    <div ref={wrapperRef} className="tv-storystage" data-map={on ? 'on' : undefined} onFocus={onFocus}>
      {children}
      {status !== 'off' && (
        <div ref={track} className="tv-story-track" style={{ '--tv-screens': timeline.screens } as CSSProperties}>
          <div ref={stage} className="tv-story-stage" data-corner={on && scene.corner ? '' : undefined}>
            {/* Positioned here; the adapter gets the plain inner element, which its stylesheet restyles. */}
            <div className="tv-story-map">
              <div ref={mapRef} className="tv-map-inner" />
            </div>
            <div ref={scrim} className="tv-story-scrim" aria-hidden="true" />
            {on && photo && stop && <PhotoReveal photo={photo} stop={stop} lensRef={lens} />}
          </div>
        </div>
      )}
    </div>
  )
}
