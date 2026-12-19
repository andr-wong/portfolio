import type { LngLat } from './types'

const EARTH_RADIUS_M = 6_371_008.8

const toRad = (deg: number): number => (deg * Math.PI) / 180

/** Great-circle distance in metres. */
export function haversineM(a: LngLat, b: LngLat): number {
  const dLat = toRad(b[1] - a[1])
  const dLng = toRad(b[0] - a[0])
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(a[1])) * Math.cos(toRad(b[1])) * Math.sin(dLng / 2) ** 2
  return 2 * EARTH_RADIUS_M * Math.asin(Math.min(1, Math.sqrt(h)))
}

const wrapLng = (lng: number): number => {
  if (lng >= -180 && lng <= 180) return lng
  return ((((lng + 180) % 360) + 360) % 360) - 180
}

/** Longitude change from a to b the short way round, in -180..180. */
function shortLngDelta(a: number, b: number): number {
  const d = b - a
  if (d > 180) return d - 360
  if (d < -180) return d + 360
  return d
}

/** Point a fraction t (0..1) of the way from a to b, going the short way round the 180° meridian. */
export function lerpLngLat(a: LngLat, b: LngLat, t: number): LngLat {
  const dLng = shortLngDelta(a[0], b[0])
  return [wrapLng(a[0] + dLng * t), a[1] + (b[1] - a[1]) * t]
}

/**
 * The route with each longitude moved by whole turns to within 180° of the one before, so a line
 * drawn through it takes the short way across the 180° meridian. Longitudes may end up beyond ±180,
 * which the map's GeoJSON and a flat projection both draw correctly.
 */
export function unwrapRoute(route: readonly LngLat[]): readonly LngLat[] {
  return route.reduce<LngLat[]>((out, [lng, lat]) => {
    const prev = out[out.length - 1]
    return [...out, [prev ? prev[0] + shortLngDelta(prev[0], lng) : lng, lat]]
  }, [])
}
