import { describe, expect, it } from 'vitest'
import { groupIntoStops, type Placed } from './stops'
import type { LngLat } from './types'

const TOKYO: LngLat = [139.767, 35.681]
const KYOTO: LngLat = [135.768, 35.011]

function photo(id: string, takenAt: string, over: Partial<Placed> = {}): Placed {
  return {
    id,
    takenAt,
    coord: TOKYO,
    pinned: false,
    country: 'JP',
    place: 'Tokyo',
    ...over,
  }
}

describe('groupIntoStops', () => {
  it('puts photos in the same city on the same day in one stop', () => {
    const stops = groupIntoStops([
      photo('a', '2026-10-01T09:00:00Z'),
      photo('b', '2026-10-01T12:00:00Z'),
      photo('c', '2026-10-01T18:00:00Z'),
    ])
    expect(stops).toHaveLength(1)
    expect(stops[0].photoIds).toEqual(['a', 'b', 'c'])
    expect(stops[0].start).toBe('2026-10-01T09:00:00Z')
    expect(stops[0].end).toBe('2026-10-01T18:00:00Z')
  })

  it('starts a new stop when the next photo is over 25 km away', () => {
    const stops = groupIntoStops([
      photo('a', '2026-10-01T09:00:00Z'),
      photo('b', '2026-10-01T10:00:00Z', { coord: KYOTO, place: 'Kyoto' }),
    ])
    expect(stops.map((s) => s.name)).toEqual(['Tokyo', 'Kyoto'])
  })

  it('starts a new stop after a 36 hour gap in the same place', () => {
    const stops = groupIntoStops([
      photo('a', '2026-10-01T09:00:00Z'),
      photo('b', '2026-10-03T00:00:00Z'),
    ])
    expect(stops).toHaveLength(2)
  })

  it('keeps one stop at exactly 36 hours', () => {
    const stops = groupIntoStops([
      photo('a', '2026-10-01T00:00:00Z'),
      photo('b', '2026-10-02T12:00:00Z'),
    ])
    expect(stops).toHaveLength(1)
  })

  it('names the stop after its most common place and country', () => {
    const near: LngLat = [135.8, 35.0]
    const stops = groupIntoStops([
      photo('a', '2026-10-01T09:00:00Z', { coord: KYOTO, place: 'Uji', country: 'XX' }),
      photo('b', '2026-10-01T10:00:00Z', { coord: KYOTO, place: 'Kyoto' }),
      photo('c', '2026-10-01T11:00:00Z', { coord: near, place: 'Kyoto' }),
    ])
    expect(stops).toHaveLength(1)
    expect(stops[0].name).toBe('Kyoto')
    expect(stops[0].country).toBe('JP')
  })

  it('sets the centre to the rounded mean of the photo coordinates', () => {
    const stops = groupIntoStops([
      photo('a', '2026-10-01T09:00:00Z', { coord: [139.0, 35.0] }),
      photo('b', '2026-10-01T10:00:00Z', { coord: [139.001, 35.0013] }),
    ])
    expect(stops[0].center).toEqual([139.001, 35.001])
  })

  it('sorts unsorted input by date first', () => {
    const sorted = [
      photo('a', '2026-10-01T09:00:00Z'),
      photo('b', '2026-10-01T10:00:00Z', { coord: KYOTO, place: 'Kyoto' }),
      photo('c', '2026-10-01T11:00:00Z', { coord: KYOTO, place: 'Kyoto' }),
    ]
    const shuffled = [sorted[2], sorted[0], sorted[1]]
    expect(groupIntoStops(shuffled)).toEqual(groupIntoStops(sorted))
  })

  it('does not mutate its input', () => {
    const input = [
      photo('b', '2026-10-01T10:00:00Z'),
      photo('a', '2026-10-01T09:00:00Z'),
    ]
    groupIntoStops(input)
    expect(input.map((p) => p.id)).toEqual(['b', 'a'])
  })

  it('returns [] for no photos', () => {
    expect(groupIntoStops([])).toEqual([])
  })

  it('marks a stop pinned only when every photo in it is pinned', () => {
    const allPinned = groupIntoStops([
      photo('a', '2026-10-01T09:00:00Z', { pinned: true }),
      photo('b', '2026-10-01T10:00:00Z', { pinned: true }),
    ])
    const some = groupIntoStops([
      photo('a', '2026-10-01T09:00:00Z', { pinned: true }),
      photo('b', '2026-10-01T10:00:00Z', { pinned: false }),
    ])
    expect(allPinned[0].pinned).toBe(true)
    expect(some[0].pinned).toBe(false)
  })
})
