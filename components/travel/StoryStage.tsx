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
import { preload } from 'react-dom'
import { buildTimeline, OPEN_RAMP, storyStateAt, type Segment, type StoryState, type Timeline } from '@/lib/travel/timeline'
import type { Album, Photo, Stop, TravelData } from '@/lib/travel/types'
import type { CreateMapPort, MapPort } from './map/MapPort'
import type { MapSupportEnv } from './map/support'
import { useMapPort, type MapStatus } from './map/useMapPort'
import PhotoReveal, { REVEAL_SIZES, revealStyle, type Viewport } from './PhotoReveal'
import { storyMapView } from './storyView'
import { clamp01, subscribeScrollProgress } from './useScrollProgress'

/** The few things that change what React renders. Everything else is written per frame. */
interface Scene {
  readonly kind: StoryState['kind']
  readonly photoId: string | null
  readonly stopId: string | null
  readonly corner: boolean
}

const NO_SCENE: Scene = { kind: 'intro', photoId: null, stopId: null, corner: false }
const sceneOf = (s: StoryState): Scene => ({ kind: s.kind, photoId: s.photoId, stopId: s.stopId, corner: s.mapMode === 'corner' })
const sameScene = (a: Scene, b: Scene): boolean =>
  a.kind === b.kind && a.photoId === b.photoId && a.stopId === b.stopId && a.corner === b.corner

/** How dark the map gets under a fully open photo. */
const MAP_DIM = 0.7
/** Share of the opening over which the map dims. */
const DIM_RAMP = 0.3
/** Lands a keyboard jump just past the point where the photo is fully open. */
const OPEN_NUDGE = 0.05

type PhotoSegment = Extract<Segment, { kind: 'photo' }>
const photoSegments = (timeline: Timeline): PhotoSegment[] =>
  timeline.segments.filter((s): s is PhotoSegment => s.kind === 'photo')

function stageViewport(stage: HTMLElement | null): Viewport {
  return { width: stage?.clientWidth || window.innerWidth, height: stage?.clientHeight || window.innerHeight }
}

/**
 * Where focus on a stop takes the story: its first photo, fully open. A stop the story passes
 * without pausing (no hero photo) is shown mid-flight on the hop that passes it.
 */
function focusProgress(timeline: Timeline, album: Album, stopId: string): number | null {
  const photo = photoSegments(timeline).find((s) => s.stopId === stopId)
  if (photo) return photo.start + (photo.end - photo.start) * (OPEN_RAMP + OPEN_NUDGE)
  const index = album.stopIds.indexOf(stopId)
  if (index === -1) return null
  const later = new Set(album.stopIds.slice(index + 1))
  const passing = timeline.segments.find((s) => (s.kind === 'travel' && later.has(s.toStopId)) || s.kind === 'outro')
  return passing ? (passing.start + passing.end) / 2 : null
}

/** The photo to fetch ahead: the next one the story will show after this scene. */
function nextPhotoId(timeline: Timeline, scene: Scene): string | null {
  const photos = photoSegments(timeline)
  if (scene.kind === 'outro') return null
  if (scene.photoId) return photos[photos.findIndex((s) => s.photoId === scene.photoId) + 1]?.photoId ?? null
  if (scene.kind === 'travel') return photos.find((s) => s.stopId === scene.stopId)?.photoId ?? null
  return photos[0]?.photoId ?? null
}

function preloadPhoto(photo: Photo): void {
  preload(photo.sources[photo.sources.length - 1].url, {
    as: 'image',
    imageSrcSet: photo.sources.map((s) => `${s.url} ${s.width}w`).join(', '),
    imageSizes: REVEAL_SIZES,
  })
}

interface Layers {
  readonly scrim: HTMLElement | null
  readonly lens: HTMLElement | null
}

/** Writes the map's dim and the reveal's transform for one frame. Reads nothing from the DOM. */
function paintFrame(state: StoryState, viewport: Viewport, port: MapPort, layers: Layers, stop: Stop | undefined): void {
  if (layers.scrim) layers.scrim.style.opacity = String(MAP_DIM * clamp01(state.open / DIM_RAMP))
  // The photo opens from its stop's dot, where the map draws it.
  if (!layers.lens || !stop || !state.photoId) return
  const style = revealStyle(port.project(stop.center), viewport, state.open)
  layers.lens.style.transform = style.transform
  layers.lens.style.opacity = style.opacity
}

/**
 * Ties the map and the reveal to scroll. Per frame: work out the story state, move the
 * camera, update the view, and write the reveal's transform and the map's dim straight
 * to the DOM. React only re-renders when the scene changes.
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
    (state: StoryState, viewport: Viewport) => {
      if (port) paintFrame(state, viewport, port, { scrim: scrim.current, lens: lens.current }, stops.get(state.stopId ?? ''))
    },
    [port, stops],
  )

  const onProgress = useCallback(
    (progress: number) => {
      if (!port) return
      const viewport = stageViewport(stage.current) // read before this frame's writes
      const state = storyStateAt(timeline, progress)
      latest.current = state
      lastStopId.current = state.kind === 'intro' ? null : (state.stopId ?? lastStopId.current)
      port.setCamera(state.camera)
      port.setView(storyMapView(album, data, state))
      paint(state, viewport)
      const next = sceneOf(state)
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
    if (latest.current) paint(latest.current, stageViewport(stage.current))
  }, [scene, paint])

  return { scene, latest, lastStopId, refs: { track, stage, scrim, lens } }
}

/**
 * Focus on anything inside a (visually hidden) stop section brings that stop on screen, so a
 * sighted keyboard user sees what they are on. CSS shows the focused control itself.
 */
function useFocusJump(
  on: boolean,
  album: Album,
  timeline: Timeline,
  latest: RefObject<StoryState | null>,
  trackRef: RefObject<HTMLElement | null>,
  stageRef: RefObject<HTMLElement | null>,
) {
  return (event: FocusEvent<HTMLElement>) => {
    const track = trackRef.current
    const section = event.target.closest<HTMLElement>('section.tv-stop')
    if (!on || !track || !section || stageRef.current?.contains(event.target)) return
    const progress = focusProgress(timeline, album, section.id.replace(/^stop-/, ''))
    if (progress === null) return
    const target = storyStateAt(timeline, progress)
    const now = latest.current
    if (now && now.kind === target.kind && now.stopId === target.stopId) return
    const viewportHeight = stageViewport(stageRef.current).height
    const rect = track.getBoundingClientRect()
    const top = rect.top + window.scrollY + progress * Math.max(0, rect.height - viewportHeight)
    window.scrollTo({ top, behavior: 'instant' })
  }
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

interface StoryStageProps {
  album: Album
  data: TravelData
  children: ReactNode
  createPort?: CreateMapPort
  /** For tests, which must supply what jsdom lacks. */
  readEnv?: () => MapSupportEnv
}

/**
 * Wraps the server-rendered StoryDocument. While the map is pending or off the page is that
 * document, untouched. When on, a sticky stage holds the map and one photo, and scrolling the
 * track moves through the story; the document's stop sections stay in the page for assistive
 * technology, visually hidden by CSS. The stage's duplicate photo and dimming are hidden from
 * assistive technology; the map is not, so its attribution stays usable (the adapter hides the canvas).
 */
export default function StoryStage({ album, data, children, createPort, readEnv }: StoryStageProps) {
  const wrapperRef = useRef<HTMLDivElement>(null)
  const mapRef = useRef<HTMLDivElement>(null)
  const { status, port } = useMapPort(mapRef, createPort, readEnv)
  const timeline = useMemo(() => buildTimeline(album, data), [album, data])
  const on = status === 'on' && port !== null
  const { scene, latest, lastStopId, refs } = useStoryFrames(album, data, on ? port : null, timeline)
  const { track, stage, scrim, lens } = refs
  useReturnToDocument(status, lastStopId, wrapperRef)
  const onFocus = useFocusJump(on, album, timeline, latest, track, stage)

  const photoById = (id: string | null) => (id ? data.photos.find((p) => p.id === id) : undefined)
  const photo = photoById(scene.photoId)
  const stop = scene.stopId ? data.stops.find((s) => s.id === scene.stopId) : undefined
  const upcoming = on ? photoById(nextPhotoId(timeline, scene)) : undefined
  if (upcoming) preloadPhoto(upcoming)

  return (
    <div ref={wrapperRef} className="tv-storystage" data-map={on ? 'on' : undefined} onFocus={onFocus}>
      {children}
      {status !== 'off' && (
        <div ref={track} className="tv-story-track" style={{ '--tv-screens': timeline.screens } as CSSProperties}>
          <div ref={stage} className="tv-story-stage" data-corner={on && scene.corner ? '' : undefined}>
            {/* Positioned here; the adapter builds its map in an element of its own inside the plain inner one. */}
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
