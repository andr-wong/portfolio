import { describe, expect, it } from 'vitest'
import { isInAnyZone, roundCoord } from '../../lib/travel/privacy'
import { parseTravelData } from '../../lib/travel/schema'
import type { LngLat } from '../../lib/travel/types'
import { buildTravelData } from './build'
import { SAMPLE } from './fixtures/sample'
import type { BuildInput, RawPhoto } from './types'

const build = (input: BuildInput = SAMPLE) => buildTravelData(input)
const album = (slug: string) => build().data.albums.find((a) => a.slug === slug)!
const CITY_CENTRE: LngLat = [138.601, -34.928]
/** The raw place of the sample photo inside the zone; it must never be published. */
const PRIVATE_PLACE = 'Sample Private Lane'

const raw = (id: string, over: Partial<RawPhoto> = {}): RawPhoto => ({
  id,
  albumName: 'Sample · Asia 2026',
  takenAt: '2026-03-02T01:10:00Z',
  coord: [139.692, 35.69],
  country: 'JP',
  place: 'Tokyo',
  caption: null,
  width: 1200,
  height: 800,
  ...over,
})

const upload = { sources: [{ width: 1200, url: '/x.svg' }], placeholder: 'data:,' }

function inputWith(photos: readonly RawPhoto[], over: Partial<BuildInput> = {}): BuildInput {
  return {
    ...SAMPLE,
    raw: photos,
    uploaded: Object.fromEntries(photos.map((p) => [p.id, upload])),
    heroIds: new Set(),
    placeOverrides: {},
    ...over,
  }
}

describe('buildTravelData with the sample', () => {
  it('produces data that passes parseTravelData', () => {
    expect(() => parseTravelData(build().data)).not.toThrow()
  })

  it('reports the photo without a location as unplaced and leaves it out', () => {
    const { data, unplaced } = build()
    expect(unplaced.map((p) => p.id)).toEqual(['sample-noloc'])
    expect(data.photos.find((p) => p.id === 'sample-noloc')).toBeUndefined()
  })

  it('places a photo without a location when an override exists', () => {
    const input = {
      ...SAMPLE,
      placeOverrides: { 'sample-noloc': { coord: [138.5159, -34.9803] as LngLat, country: 'AU', place: 'Glenelg' } },
    }
    const { data, unplaced } = build(input)
    expect(unplaced).toEqual([])
    expect(data.photos.find((p) => p.id === 'sample-noloc')?.place).toBe('Glenelg')
  })

  it('pins the photo inside the zone to the city centre', () => {
    const { data } = build()
    const photo = data.photos.find((p) => p.id === 'sample-zone')!
    const stop = data.stops.find((s) => s.id === photo.stopId)!
    expect(photo).toMatchObject({ pinned: true, coord: CITY_CENTRE })
    expect(stop).toMatchObject({ pinned: true, center: CITY_CENTRE })
  })

  it('publishes the city name, never the raw place, for a pinned photo', () => {
    const { data } = build()
    const photo = data.photos.find((p) => p.id === 'sample-zone-street')!
    const stop = data.stops.find((s) => s.id === photo.stopId)!
    expect(photo).toMatchObject({ pinned: true, place: 'Adelaide' })
    expect(stop.name).toBe('Adelaide')
    expect(JSON.stringify(data)).not.toContain(PRIVATE_PLACE)
  })

  it('never publishes the raw place of a pinned photo, even when it names the stop', () => {
    const zone = { center: [10, 50] as LngLat, radiusM: 300 }
    const photos = [0, 1, 2].map((i) => raw(`z-${i}`, { coord: [10.0004, 50], place: PRIVATE_PLACE, takenAt: `2026-03-02T0${i}:00:00Z` }))
    const { data } = build(inputWith(photos, { zones: [zone] }))
    expect(data.photos.map((p) => p.place)).toEqual(['Adelaide', 'Adelaide', 'Adelaide'])
    expect(data.stops.map((s) => s.name)).toEqual(['Adelaide'])
    expect(JSON.stringify(data)).not.toContain(PRIVATE_PLACE)
  })

  it('publishes no coordinate inside any zone, all rounded', () => {
    const { data } = build()
    const coords = [
      ...data.photos.map((p) => p.coord),
      ...data.stops.map((s) => s.center),
      data.home.coord,
    ]
    for (const c of coords) {
      expect(isInAnyZone(c, SAMPLE.zones)).toBe(false)
      expect(roundCoord(c)).toEqual(c)
    }
    expect(data.home.coord).toEqual(CITY_CENTRE)
  })

  it('sets hero from heroIds only', () => {
    const { data } = build()
    const heroes = data.photos.filter((p) => p.hero).map((p) => p.id)
    expect(heroes.sort()).toEqual([...SAMPLE.heroIds].filter((id) => id !== 'sample-noloc').sort())
    expect(data.photos.filter((p) => p.stopId === 'sample-asia-2026-4').some((p) => p.hero)).toBe(false)
  })

  it('orders albums by their order setting and gives each its countries', () => {
    const reversed = { ...SAMPLE, albums: SAMPLE.albums.map((a) => ({ ...a, order: 10 - a.order })) }
    expect(build().data.albums.map((a) => a.slug)).toEqual(['sample-asia-2026', 'sample-europe-2024', 'sample-adelaide'])
    expect(build(reversed).data.albums.map((a) => a.slug)).toEqual(['sample-adelaide', 'sample-europe-2024', 'sample-asia-2026'])
    expect(album('sample-asia-2026').countries).toEqual(['JP', 'KR', 'TH', 'TW'])
  })

  it('uses the days setting, not a count of photo dates', () => {
    expect(album('sample-asia-2026').days).toBe(53)
  })

  it('numbers stops per album in date order and sets album dates', () => {
    const a = album('sample-asia-2026')
    expect(a.stopIds).toEqual(['sample-asia-2026-1', 'sample-asia-2026-2', 'sample-asia-2026-3', 'sample-asia-2026-4', 'sample-asia-2026-5'])
    expect([a.start, a.end]).toEqual(['2026-03-02T01:10:00Z', '2026-04-16T10:00:00Z'])
    expect(build().data.stops.filter((s) => s.albumSlug === 'sample-adelaide').map((s) => s.name)).toEqual(['Glenelg', 'Adelaide Hills', 'Adelaide'])
  })

  it('is deterministic: same input, deep-equal output', () => {
    expect(build()).toEqual(build())
  })

  it('does not modify its input', () => {
    const before = JSON.stringify(SAMPLE.raw)
    build()
    expect(JSON.stringify(SAMPLE.raw)).toBe(before)
  })
})

describe('buildTravelData edge cases', () => {
  it('drops a photo removed from the input on the next run', () => {
    const smaller = { ...SAMPLE, raw: SAMPLE.raw.filter((p) => p.id !== 'sample-001') }
    const { data } = build(smaller)
    expect(data.photos.find((p) => p.id === 'sample-001')).toBeUndefined()
    expect(data.stops.flatMap((s) => s.photoIds)).not.toContain('sample-001')
  })

  it('skips a photo whose album has no settings entry and reports it', () => {
    const { data, unplaced } = build(inputWith([raw('a'), raw('b', { albumName: 'Sample · Nowhere' })]))
    expect(data.photos.map((p) => p.id)).toEqual(['a'])
    expect(unplaced.map((p) => p.id)).toEqual(['b'])
  })

  it('reports a photo with no upload and leaves it out', () => {
    const input = inputWith([raw('a'), raw('b')])
    const { data, unplaced } = build({ ...input, uploaded: { a: upload } })
    expect(data.photos.map((p) => p.id)).toEqual(['a'])
    expect(unplaced.map((p) => p.id)).toEqual(['b'])
  })

  it('reports a photo with a coord but no country as unplaced', () => {
    const { data, unplaced } = build(inputWith([raw('a'), raw('b', { country: null })]))
    expect(unplaced.map((p) => p.id)).toEqual(['b'])
    expect(data.photos.map((p) => p.id)).toEqual(['a'])
  })

  it('reports a photo with a coord but no place as unplaced', () => {
    const { unplaced } = build(inputWith([raw('a', { place: null })]))
    expect(unplaced.map((p) => p.id)).toEqual(['a'])
  })

  it('leaves out an album with no placed photos', () => {
    const { data } = build(inputWith([raw('a', { coord: null })]))
    expect(data.albums).toEqual([])
  })

  it('rounds the home coordinate', () => {
    expect(build().data.home.coord).toEqual(CITY_CENTRE)
  })

  it('throws a clear error when the city centre is inside a zone', () => {
    const input = { ...SAMPLE, zones: [{ center: [138.6007, -34.9285] as LngLat, radiusM: 200 }] }
    expect(() => build(input)).toThrow(/city centre.*private zone/)
  })

  it('throws when only the rounded city centre is inside a zone', () => {
    const input = { ...SAMPLE, zones: [{ center: [138.601, -34.929] as LngLat, radiusM: 5 }], home: { name: 'Adelaide', coord: [138.6014, -34.9289] as LngLat } }
    expect(() => build(input)).toThrow(/city centre/)
  })

  it.each([
    ['a NaN radius', { center: [138.45, -34.9] as LngLat, radiusM: Number.NaN }],
    ['a negative radius', { center: [138.45, -34.9] as LngLat, radiusM: -300 }],
    ['a zero radius', { center: [138.45, -34.9] as LngLat, radiusM: 0 }],
    ['an infinite radius', { center: [138.45, -34.9] as LngLat, radiusM: Number.POSITIVE_INFINITY }],
    ['a NaN coordinate', { center: [Number.NaN, -34.9] as LngLat, radiusM: 300 }],
  ])('fails closed on a private zone with %s instead of matching nothing', (_name, zone) => {
    expect(() => build({ ...SAMPLE, zones: [...SAMPLE.zones, zone] })).toThrow(/private zone 2 is invalid/)
  })

  it('replaces a stop centre that lands inside a zone and marks the stop pinned', () => {
    const zone = { center: [10, 50] as LngLat, radiusM: 300 }
    const around = [
      [10.006, 50],
      [9.994, 50],
      [10, 50.004],
      [10, 49.996],
    ] as const
    const photos = around.map((c, i) => raw(`ring-${i}`, { coord: c, takenAt: `2026-03-02T0${i}:00:00Z` }))
    const { data } = build(inputWith(photos, { zones: [zone] }))
    expect(data.photos.every((p) => !p.pinned && !isInAnyZone(p.coord, [zone]))).toBe(true)
    expect(data.stops).toHaveLength(1)
    expect(data.stops[0]).toMatchObject({ center: CITY_CENTRE, pinned: true })
  })
})
