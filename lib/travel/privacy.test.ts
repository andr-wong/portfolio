import { describe, expect, it } from 'vitest'
import { haversineM } from './geo'
import { isInAnyZone, publishCoord, roundCoord } from './privacy'
import type { LngLat } from './types'

const CENTRE: LngLat = [138.6007, -34.9285]
const ZONE = { center: [138.5123, -34.9811] as LngLat, radiusM: 500 }
// Due north of the zone centre, about 502 m away: outside the 500 m radius,
// but 3-decimal rounding moves it to about 445 m, inside.
const JUST_OUTSIDE: LngLat = [138.5123, -34.976585]

describe('roundCoord', () => {
  it('rounds to 3 decimals', () => {
    expect(roundCoord([139.767125, 35.681236])).toEqual([139.767, 35.681])
  })

  it('does not mutate its input', () => {
    const input: LngLat = [139.767125, 35.681236]
    roundCoord(input)
    expect(input).toEqual([139.767125, 35.681236])
  })
})

describe('publishCoord', () => {
  it('pins a photo inside a zone to the city centre', () => {
    expect(publishCoord([138.5125, -34.9812], [ZONE], CENTRE)).toEqual({ coord: CENTRE, pinned: true })
  })

  it('keeps a photo outside every zone, rounded', () => {
    expect(publishCoord([138.5112, -34.9289], [ZONE], CENTRE)).toEqual({ coord: [138.511, -34.929], pinned: false })
  })

  it('pins when the true point is outside but rounding would land it inside', () => {
    const trueDistance = haversineM(JUST_OUTSIDE, ZONE.center)
    expect(trueDistance).toBeGreaterThan(ZONE.radiusM)
    expect(haversineM(roundCoord(JUST_OUTSIDE), ZONE.center)).toBeLessThanOrEqual(ZONE.radiusM)
    expect(isInAnyZone(JUST_OUTSIDE, [ZONE])).toBe(false)

    const r = publishCoord(JUST_OUTSIDE, [ZONE], CENTRE)
    expect(r).toEqual({ coord: CENTRE, pinned: true })
    expect(isInAnyZone(r.coord, [ZONE]) && !r.pinned).toBe(false)
  })

  it('never publishes a coordinate inside a zone unless pinned', () => {
    const r = publishCoord([138.5123, -34.9811], [ZONE], CENTRE)
    expect(r.pinned).toBe(true)
  })

  it('pins when any one of several zones matches', () => {
    const far = { center: [10, 10] as LngLat, radiusM: 100 }
    expect(publishCoord([138.5125, -34.9812], [far, ZONE], CENTRE).pinned).toBe(true)
  })

  it('rounds only, with no zones', () => {
    expect(publishCoord([138.5112, -34.9289], [], CENTRE)).toEqual({ coord: [138.511, -34.929], pinned: false })
  })
})

describe('haversineM', () => {
  it('Adelaide to Tokyo is about 7,840 km', () => {
    expect(haversineM(CENTRE, [139.767, 35.681]) / 1000).toBeGreaterThan(7700)
    expect(haversineM(CENTRE, [139.767, 35.681]) / 1000).toBeLessThan(7950)
  })

  it('is zero for identical points', () => {
    expect(haversineM(CENTRE, CENTRE)).toBe(0)
  })
})
