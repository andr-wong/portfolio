import { describe, expect, it } from 'vitest'
import {
  albumRoute,
  allCountries,
  heroPhotos,
  MAX_HEROES_PER_STOP,
  photoAlt,
  travelCounts,
} from './atlas'
import { lerpLngLat } from './geo'
import type { Album, LngLat, Photo, Stop, TravelData } from './types'

const HOME: LngLat = [0.5, 1.5]

function mkPhoto(id: string, over: Partial<Photo> = {}): Photo {
  return {
    id,
    albumSlug: 'japan',
    stopId: 'japan-kyoto',
    sources: [{ width: 640, url: `/${id}.jpg` }],
    width: 3,
    height: 2,
    placeholder: 'data:image/jpeg;base64,AA',
    takenAt: '2026-10-05T03:00:00Z',
    coord: [135.768, 35.011],
    pinned: false,
    country: 'JP',
    place: 'Kyoto',
    hero: true,
    caption: null,
    ...over,
  }
}

function mkStop(id: string, center: LngLat, photoIds: string[], country = 'JP'): Stop {
  return {
    id,
    albumSlug: 'japan',
    name: id,
    country,
    start: '2026-10-01T00:00:00Z',
    end: '2026-10-02T00:00:00Z',
    center,
    pinned: false,
    photoIds,
  }
}

function mkAlbum(slug: string, over: Partial<Album> = {}): Album {
  return {
    slug,
    title: `Sample ${slug}`,
    start: '2026-10-01T00:00:00Z',
    end: '2026-10-10T00:00:00Z',
    days: 9,
    hasRoute: true,
    order: 0,
    countries: ['JP'],
    stopIds: [],
    ...over,
  }
}

const tokyo = mkStop('japan-tokyo', [139.767, 35.681], ['p1'])
const kyoto = mkStop('japan-kyoto', [135.768, 35.011], ['p2'])
const data: TravelData = {
  home: { name: 'Sample home', coord: HOME },
  albums: [
    mkAlbum('japan', { stopIds: [tokyo.id, kyoto.id], countries: ['JP'] }),
    mkAlbum('europe', {
      hasRoute: false,
      order: 1,
      countries: ['IT', 'FR', 'JP'],
      stopIds: [],
    }),
  ],
  stops: [tokyo, kyoto],
  photos: [mkPhoto('p1'), mkPhoto('p2')],
}

describe('lerpLngLat', () => {
  it('goes the short way across the 180° meridian', () => {
    const mid = lerpLngLat([170, 0], [-170, 0], 0.5)
    expect(Math.abs(Math.abs(mid[0]) - 180)).toBeLessThan(1e-6)
  })

  it('goes the short way across the meridian in the other direction', () => {
    const mid = lerpLngLat([-170, 0], [170, 0], 0.25)
    expect(mid[0]).toBeCloseTo(-175, 6)
  })

  it('returns the ends at 0 and 1', () => {
    expect(lerpLngLat([10, 20], [30, 40], 0)).toEqual([10, 20])
    expect(lerpLngLat([10, 20], [30, 40], 1)).toEqual([30, 40])
  })

  it('interpolates latitude linearly', () => {
    expect(lerpLngLat([0, -10], [0, 30], 0.5)).toEqual([0, 10])
  })
})

describe('albumRoute', () => {
  it('starts and ends at home with stop centres between', () => {
    expect(albumRoute(data.albums[0], data)).toEqual([
      HOME,
      tokyo.center,
      kyoto.center,
      HOME,
    ])
  })

  it('is empty for an album without a route', () => {
    expect(albumRoute(data.albums[1], data)).toEqual([])
  })

  it('throws on a stop id that does not exist', () => {
    const broken = mkAlbum('x', { stopIds: ['nope'] })
    expect(() => albumRoute(broken, data)).toThrow(/nope/)
  })
})

describe('allCountries and travelCounts', () => {
  it('allCountries is sorted and unique across albums', () => {
    expect(allCountries(data)).toEqual(['FR', 'IT', 'JP'])
  })

  it('travelCounts counts countries, photos and albums', () => {
    expect(travelCounts(data)).toEqual({ countries: 3, photos: 2, albums: 2 })
  })
})

describe('photoAlt', () => {
  it('uses the caption when there is one', () => {
    expect(photoAlt(mkPhoto('c', { caption: 'Fushimi Inari at dawn' }))).toBe(
      'Fushimi Inari at dawn',
    )
  })

  it('falls back to place and month', () => {
    expect(photoAlt(mkPhoto('n'))).toBe('Kyoto, October 2026')
  })

  it('uses the UTC month, not the local one', () => {
    expect(photoAlt(mkPhoto('n', { takenAt: '2026-12-31T23:30:00Z' }))).toBe(
      'Kyoto, December 2026',
    )
  })
})

describe('heroPhotos', () => {
  it('returns at most 5, in date order, heroes only', () => {
    const ids = ['h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'h7']
    const photos = ids.map((id, i) =>
      mkPhoto(id, {
        takenAt: `2026-10-0${i + 1}T00:00:00Z`,
        hero: id !== 'h2',
      }),
    )
    const stop = mkStop('s', [0, 0], ['h7', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6'])
    const out = heroPhotos(stop, { ...data, photos })
    expect(MAX_HEROES_PER_STOP).toBe(5)
    expect(out.map((p) => p.id)).toEqual(['h1', 'h3', 'h4', 'h5', 'h6'])
  })

  it('ignores photos of other stops', () => {
    const out = heroPhotos(kyoto, data)
    expect(out.map((p) => p.id)).toEqual(['p2'])
  })
})
