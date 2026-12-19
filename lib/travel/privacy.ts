import { haversineM } from './geo'
import type { LngLat } from './types'

export interface Zone {
  readonly center: LngLat
  readonly radiusM: number
}

export const COORD_DECIMALS = 3

const SCALE = 10 ** COORD_DECIMALS

const roundValue = (n: number): number => Math.round(n * SCALE) / SCALE

export function roundCoord(c: LngLat): LngLat {
  return [roundValue(c[0]), roundValue(c[1])]
}

export function isInAnyZone(c: LngLat, zones: readonly Zone[]): boolean {
  return zones.some((z) => haversineM(c, z.center) <= z.radiusM)
}

/** Rounded coordinate, or the city centre when the true one is inside a zone. */
export function publishCoord(
  c: LngLat,
  zones: readonly Zone[],
  cityCentre: LngLat,
): { readonly coord: LngLat; readonly pinned: boolean } {
  const rounded = roundCoord(c)
  if (isInAnyZone(c, zones) || isInAnyZone(rounded, zones)) {
    return { coord: cityCentre, pinned: true }
  }
  return { coord: rounded, pinned: false }
}
