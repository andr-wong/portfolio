import { albumRoute, heroPhotos } from './atlas'
import { haversineM, lerpLngLat } from './geo'
import { TravelDataError, type Album, type LngLat, type Stop, type TravelData } from './types'

export interface Camera {
  readonly center: LngLat
  readonly zoom: number
  readonly pitch: number
  readonly bearing: number
}

/** Lengths in viewport heights. */
export const SCREENS = { intro: 1, travel: 1.5, photo: 1, outro: 1 } as const
export const ZOOM = { globe: 1.6, stop: 13, pinned: 10 } as const
export const STOP_PITCH = 55
/** Share of a photo segment spent opening or closing. */
export const OPEN_RAMP = 0.25

export type Segment =
  | { readonly kind: 'intro' | 'outro'; readonly start: number; readonly end: number }
  | { readonly kind: 'travel'; readonly start: number; readonly end: number; readonly toStopId: string }
  | {
      readonly kind: 'photo'
      readonly start: number
      readonly end: number
      readonly stopId: string
      readonly photoId: string
      readonly first: boolean
      readonly last: boolean
    }

export interface Timeline {
  readonly segments: readonly Segment[]
  readonly screens: number
  readonly globe: Camera
  readonly route: readonly LngLat[]
  /** Resting camera for each stop that has segments, keyed by stop id. */
  readonly cameras: Readonly<Record<string, Camera>>
  /** Share (0..1) of the route's length reached on arriving at each stop that has segments. Empty without a route. */
  readonly routeShares: Readonly<Record<string, number>>
}

export interface StoryState {
  readonly kind: Segment['kind']
  readonly camera: Camera
  readonly stopId: string | null
  readonly photoId: string | null
  /** 0 = a dot on the map, 1 = full screen. */
  readonly open: number
  /** Corner whenever open === 1. */
  readonly mapMode: 'full' | 'corner'
  /** 0..1 share of the route drawn. */
  readonly routeProgress: number
}

/** A hop at least this long lifts the camera as far as it goes. */
const FAR_HOP_M = 1_500_000
/** Largest share of the way to the globe a mid-flight camera is lifted. */
const MAX_LIFT = 0.9

type Draft = Segment extends infer S ? (S extends Segment ? Omit<S, 'start' | 'end'> : never) : never

const wrapLng = (lng: number): number =>
  lng >= -180 && lng <= 180 ? lng : ((((lng + 180) % 360) + 360) % 360) - 180

const mix = (a: number, b: number, t: number): number => a + (b - a) * t

const easeInOutCubic = (u: number): number =>
  u < 0.5 ? 4 * u * u * u : 1 - (-2 * u + 2) ** 3 / 2

/** Midpoint of the stops' extent, the short way round the 180° meridian. */
function globeCentre(stops: readonly Stop[], data: TravelData): LngLat {
  if (stops.length === 0) return data.home.coord
  const anchor = stops[0].center[0]
  const offsets = stops.map(({ center }) => {
    let d = center[0] - anchor
    if (d > 180) d -= 360
    else if (d < -180) d += 360
    return d
  })
  const lats = stops.map(({ center }) => center[1])
  return [
    wrapLng(anchor + (Math.min(...offsets) + Math.max(...offsets)) / 2),
    (Math.min(...lats) + Math.max(...lats)) / 2,
  ]
}

function restingCamera(stop: Stop): Camera {
  return {
    center: stop.center,
    zoom: stop.pinned ? ZOOM.pinned : ZOOM.stop,
    pitch: STOP_PITCH,
    bearing: 0,
  }
}

function draftsFor(stops: readonly Stop[], data: TravelData): readonly Draft[] {
  const drafts: Draft[] = [{ kind: 'intro' }]
  for (const stop of stops) {
    const heroes = heroPhotos(stop, data)
    if (heroes.length === 0) continue
    drafts.push({ kind: 'travel', toStopId: stop.id })
    heroes.forEach((photo, i) =>
      drafts.push({
        kind: 'photo',
        stopId: stop.id,
        photoId: photo.id,
        first: i === 0,
        last: i === heroes.length - 1,
      }),
    )
  }
  return [...drafts, { kind: 'outro' }]
}

function withBounds(drafts: readonly Draft[]): { segments: Segment[]; screens: number } {
  const lengths = drafts.map((d) => SCREENS[d.kind])
  const screens = lengths.reduce((sum, n) => sum + n, 0)
  let cursor = 0
  const segments = drafts.map((d, i) => {
    const start = cursor / screens
    cursor += lengths[i]
    return { ...d, start, end: cursor / screens } as Segment
  })
  return { segments, screens }
}

export function buildTimeline(album: Album, data: TravelData): Timeline {
  const stops = album.stopIds.map((id) => {
    const stop = data.stops.find((s) => s.id === id)
    if (!stop) throw new TravelDataError(`Album ${album.slug} lists unknown stop ${id}`)
    return stop
  })
  const { segments, screens } = withBounds(draftsFor(stops, data))
  const staged = new Set(segments.flatMap((s) => (s.kind === 'travel' ? [s.toStopId] : [])))
  const cameras = Object.fromEntries(
    stops.filter((s) => staged.has(s.id)).map((s) => [s.id, restingCamera(s)]),
  )
  const globe: Camera = { center: globeCentre(stops, data), zoom: ZOOM.globe, pitch: 0, bearing: 0 }
  const route = albumRoute(album, data)
  const routeShares = stopRouteShares(stops, route, staged)
  return { segments, screens, globe, route, cameras, routeShares }
}

/**
 * Camera between two resting cameras. Eases in and out, and on long hops lifts
 * towards the globe mid-flight. Exactly `from` at u = 0 and exactly `to` at u = 1.
 */
function flightCamera(from: Camera, to: Camera, u: number, globe: Camera): Camera {
  if (u <= 0) return from
  if (u >= 1) return to
  const e = easeInOutCubic(u)
  const far = Math.min(MAX_LIFT, haversineM(from.center, to.center) / FAR_HOP_M)
  const lift = far * Math.sin(Math.PI * e)
  return {
    center: lerpLngLat(from.center, to.center, e),
    zoom: mix(mix(from.zoom, to.zoom, e), globe.zoom, lift),
    pitch: mix(mix(from.pitch, to.pitch, e), globe.pitch, lift),
    bearing: mix(from.bearing, to.bearing, e),
  }
}

/** Camera the visitor is resting at when segment `index` begins. */
function cameraBefore(timeline: Timeline, index: number): Camera {
  for (let i = index - 1; i >= 0; i--) {
    const seg = timeline.segments[i]
    if (seg.kind === 'photo') return timeline.cameras[seg.stopId]
  }
  return timeline.globe
}

/** Share of the route's length at each vertex. All zero when the route has no length. */
function vertexShares(route: readonly LngLat[]): readonly number[] {
  const cumulative = route.reduce<number[]>((acc, point, i) => {
    acc.push(i === 0 ? 0 : acc[i - 1] + haversineM(route[i - 1], point))
    return acc
  }, [])
  const total = cumulative[cumulative.length - 1] ?? 0
  return cumulative.map((d) => (total > 0 ? d / total : 0))
}

/** Route is home, the album's stops in order, home: stop i sits at vertex i + 1. */
function stopRouteShares(
  stops: readonly Stop[],
  route: readonly LngLat[],
  staged: ReadonlySet<string>,
): Readonly<Record<string, number>> {
  if (route.length === 0) return {}
  const shares = vertexShares(route)
  return Object.fromEntries(stops.flatMap((s, i) => (staged.has(s.id) ? [[s.id, shares[i + 1]]] : [])))
}

/** Route share reached by the end of a segment. The outro completes the route. */
function arrivalShare(timeline: Timeline, seg: Segment): number {
  if (timeline.route.length === 0) return 0
  if ('toStopId' in seg) return timeline.routeShares[seg.toStopId]
  if ('stopId' in seg) return timeline.routeShares[seg.stopId]
  return seg.kind === 'outro' ? 1 : 0
}

function openAmount(seg: Extract<Segment, { kind: 'photo' }>, u: number): number {
  const opening = seg.first ? u / OPEN_RAMP : 1
  const closing = seg.last ? (1 - u) / OPEN_RAMP : 1
  return Math.max(0, Math.min(1, opening, closing))
}

const clampProgress = (progress: number): number =>
  Number.isNaN(progress) ? 0 : Math.min(1, Math.max(0, progress))

export function storyStateAt(timeline: Timeline, progress: number): StoryState {
  const p = clampProgress(progress)
  const found = timeline.segments.findIndex((s) => p >= s.start && p < s.end)
  const index = found === -1 ? timeline.segments.length - 1 : found
  const seg = timeline.segments[index]
  const u = Math.min(1, Math.max(0, (p - seg.start) / (seg.end - seg.start)))
  const shareFrom = index === 0 ? 0 : arrivalShare(timeline, timeline.segments[index - 1])
  const shareTo = arrivalShare(timeline, seg)
  const eased = easeInOutCubic(u)
  const base = { kind: seg.kind, stopId: null, photoId: null, open: 0, mapMode: 'full' } as const

  if (seg.kind === 'photo') {
    const open = openAmount(seg, u)
    return {
      ...base,
      camera: timeline.cameras[seg.stopId],
      stopId: seg.stopId,
      photoId: seg.photoId,
      open,
      mapMode: open === 1 ? 'corner' : 'full',
      routeProgress: shareTo,
    }
  }
  if (seg.kind === 'travel') {
    const camera = flightCamera(cameraBefore(timeline, index), timeline.cameras[seg.toStopId], u, timeline.globe)
    return { ...base, camera, stopId: seg.toStopId, routeProgress: mix(shareFrom, shareTo, eased) }
  }
  const camera =
    seg.kind === 'outro'
      ? flightCamera(cameraBefore(timeline, index), timeline.globe, u, timeline.globe)
      : timeline.globe
  return { ...base, camera, routeProgress: mix(shareFrom, shareTo, eased) }
}
