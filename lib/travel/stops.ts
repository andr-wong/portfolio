import { haversineM } from './geo'
import { roundCoord } from './privacy'
import type { LngLat } from './types'

export const STOP_GAP_KM = 25
export const STOP_GAP_HOURS = 36

export interface Placed {
  readonly id: string
  readonly takenAt: string
  readonly coord: LngLat
  readonly pinned: boolean
  readonly country: string
  readonly place: string
}

export interface StopDraft {
  readonly name: string
  readonly country: string
  readonly start: string
  readonly end: string
  readonly center: LngLat
  readonly pinned: boolean
  readonly photoIds: readonly string[]
}

const HOUR_MS = 3_600_000
const KM_M = 1000

const time = (p: Placed): number => Date.parse(p.takenAt)

function byDate(a: Placed, b: Placed): number {
  return time(a) - time(b) || a.id.localeCompare(b.id)
}

function startsNewStop(prev: Placed, next: Placed): boolean {
  return (
    haversineM(prev.coord, next.coord) > STOP_GAP_KM * KM_M ||
    time(next) - time(prev) > STOP_GAP_HOURS * HOUR_MS
  )
}

/** Most frequent value; the earliest seen wins a tie. */
function mostCommon(values: readonly string[]): string {
  const counts = new Map<string, number>()
  for (const v of values) counts.set(v, (counts.get(v) ?? 0) + 1)
  let best = values[0]
  for (const [v, n] of counts) {
    if (n > (counts.get(best) ?? 0)) best = v
  }
  return best
}

function meanCoord(photos: readonly Placed[]): LngLat {
  const n = photos.length
  const lng = photos.reduce((sum, p) => sum + p.coord[0], 0) / n
  const lat = photos.reduce((sum, p) => sum + p.coord[1], 0) / n
  return roundCoord([lng, lat])
}

function toStop(photos: readonly Placed[]): StopDraft {
  return {
    name: mostCommon(photos.map((p) => p.place)),
    country: mostCommon(photos.map((p) => p.country)),
    start: photos[0].takenAt,
    end: photos[photos.length - 1].takenAt,
    center: meanCoord(photos),
    pinned: photos.every((p) => p.pinned),
    photoIds: photos.map((p) => p.id),
  }
}

/** Date-ordered photos of one album into date-ordered stops. A new stop starts when the next photo is more than STOP_GAP_KM away or more than STOP_GAP_HOURS later. */
export function groupIntoStops(photos: readonly Placed[]): readonly StopDraft[] {
  const sorted = [...photos].sort(byDate)
  const groups: Placed[][] = []
  for (const photo of sorted) {
    const current = groups[groups.length - 1]
    if (current && !startsNewStop(current[current.length - 1], photo)) {
      current.push(photo)
    } else {
      groups.push([photo])
    }
  }
  return groups.map(toStop)
}
