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

/** Point a fraction t (0..1) of the way from a to b, going the short way round the 180° meridian. */
export function lerpLngLat(a: LngLat, b: LngLat, t: number): LngLat {
  let dLng = b[0] - a[0]
  if (dLng > 180) dLng -= 360
  else if (dLng < -180) dLng += 360
  return [wrapLng(a[0] + dLng * t), a[1] + (b[1] - a[1]) * t]
}
