import type { Camera } from '@/lib/travel/timeline'
import type { LngLat } from '@/lib/travel/types'
import type { MapView } from './MapPort'

/** Pure conversions between the port's types and what the map library takes. */

type Position = [number, number]

interface Feature<G, P> {
  readonly type: 'Feature'
  readonly properties: P
  readonly geometry: G
}

interface FeatureCollection<G, P> {
  readonly type: 'FeatureCollection'
  readonly features: Feature<G, P>[]
}

export type RoutesData = FeatureCollection<{ type: 'LineString'; coordinates: Position[] }, Record<string, never>>
export type DotsData = FeatureCollection<{ type: 'Point'; coordinates: Position }, { id: string }>

const position = (coord: LngLat): Position => [coord[0], coord[1]]

export function routesData(routes: MapView['routes']): RoutesData {
  return {
    type: 'FeatureCollection',
    features: routes
      .filter((route) => route.length >= 2)
      .map((route) => ({
        type: 'Feature',
        properties: {},
        geometry: { type: 'LineString', coordinates: route.map(position) },
      })),
  }
}

export function dotsData(dots: MapView['dots']): DotsData {
  return {
    type: 'FeatureCollection',
    features: dots.map((dot) => ({
      type: 'Feature',
      properties: { id: dot.id },
      geometry: { type: 'Point', coordinates: position(dot.coord) },
    })),
  }
}

export interface CameraJump {
  readonly center: Position
  readonly zoom: number
  readonly pitch: number
  readonly bearing: number
}

export function cameraOptions(camera: Camera): CameraJump {
  return { center: position(camera.center), zoom: camera.zoom, pitch: camera.pitch, bearing: camera.bearing }
}

const sameCoord = (a: LngLat, b: LngLat) => a[0] === b[0] && a[1] === b[1]

export function sameCamera(a: Camera | null, b: Camera): boolean {
  if (a === null) return false
  return a.zoom === b.zoom && a.pitch === b.pitch && a.bearing === b.bearing && sameCoord(a.center, b.center)
}

function sameList<T>(a: readonly T[], b: readonly T[], same: (x: T, y: T) => boolean): boolean {
  return a === b || (a.length === b.length && a.every((x, i) => same(x, b[i])))
}

const sameRoute = (a: readonly LngLat[], b: readonly LngLat[]) => sameList(a, b, sameCoord)
const sameDot = (a: MapView['dots'][number], b: MapView['dots'][number]) => a.id === b.id && sameCoord(a.coord, b.coord)

export interface ViewChanges {
  readonly countries: boolean
  readonly routes: boolean
  readonly progress: boolean
  readonly dots: boolean
  readonly active: boolean
}

/** Which parts of the view differ, so a scroll frame touches only what moved. */
export function viewChanges(prev: MapView | null, next: MapView): ViewChanges {
  if (prev === null) return { countries: true, routes: true, progress: true, dots: true, active: true }
  return {
    countries: !sameList(prev.countries, next.countries, (a, b) => a === b),
    routes: !sameList(prev.routes, next.routes, sameRoute),
    progress: prev.routeProgress !== next.routeProgress,
    dots: !sameList(prev.dots, next.dots, sameDot),
    active: prev.activeDotId !== next.activeDotId,
  }
}

export const PULSE_PERIOD_MS = 1600
const PULSE_MIN_RADIUS = 5
const PULSE_MAX_RADIUS = 18
const PULSE_MAX_OPACITY = 0.55

/** The active dot's halo at time `ms`: grows and fades, once per period. */
export function pulseAt(ms: number): { readonly radius: number; readonly opacity: number } {
  const t = (((ms % PULSE_PERIOD_MS) + PULSE_PERIOD_MS) % PULSE_PERIOD_MS) / PULSE_PERIOD_MS
  const eased = 1 - (1 - t) * (1 - t)
  return {
    radius: PULSE_MIN_RADIUS + (PULSE_MAX_RADIUS - PULSE_MIN_RADIUS) * eased,
    opacity: PULSE_MAX_OPACITY * (1 - t),
  }
}

/**
 * The map reports every failed request as an error, including one missing
 * tile. Only these end the map: anything before the style first loads, and a
 * rejected token afterwards.
 */
export function isFatalMapError(error: { readonly loaded: boolean; readonly status: number | undefined }): boolean {
  if (!error.loaded) return true
  return error.status === 401 || error.status === 403
}
