import { describe, expect, it } from 'vitest'
import { unwrapRoute } from './geo'
import type { LngLat } from './types'

const lngs = (route: readonly LngLat[]) => route.map((c) => c[0])

describe('unwrapRoute', () => {
  it('carries a hop across the 180° meridian past 180, the short way', () => {
    expect(unwrapRoute([[179, 10], [-179, 12]])).toEqual([[179, 10], [181, 12]])
    expect(unwrapRoute([[-179, 0], [179, 0]])).toEqual([[-179, 0], [-181, 0]])
  })

  it('keeps every vertex within 180° of the one before, on a route that crosses out and back', () => {
    const adelaide: LngLat = [138.6, -34.9]
    const route: LngLat[] = [adelaide, [-118.2, 34.1], [-74, 40.7], adelaide]
    const out = unwrapRoute(route)
    expect(lngs(out)).toEqual([138.6, expect.closeTo(241.8, 6), expect.closeTo(286, 6), expect.closeTo(138.6, 6)])
    out.slice(1).forEach((c, i) => expect(Math.abs(c[0] - out[i][0])).toBeLessThanOrEqual(180))
    expect(out.map((c) => c[1])).toEqual(route.map((c) => c[1]))
  })

  it('leaves a route that never crosses as it is, and does not modify its input', () => {
    const route: LngLat[] = [[139.7, 35.7], [126.98, 37.57], [100.5, 13.76]]
    const before = JSON.stringify(route)
    expect(unwrapRoute(route)).toEqual(route)
    expect(JSON.stringify(route)).toBe(before)
  })

  it('handles empty and single-point routes', () => {
    expect(unwrapRoute([])).toEqual([])
    expect(unwrapRoute([[10, 20]])).toEqual([[10, 20]])
  })
})
