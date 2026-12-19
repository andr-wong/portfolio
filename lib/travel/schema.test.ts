import { describe, expect, it } from 'vitest'
import { parseTravelData, TravelDataError } from './schema'

const PHOTO = {
  id: 'p1',
  albumSlug: 'sample-japan',
  stopId: 's1',
  sources: [
    { width: 640, url: '/travel/p1-640.jpg' },
    { width: 1600, url: '/travel/p1-1600.jpg' },
  ],
  width: 1600,
  height: 1067,
  placeholder: 'data:image/jpeg;base64,AAAA',
  takenAt: '2025-04-02T09:30:00Z',
  coord: [139.7, 35.7],
  pinned: false,
  country: 'JP',
  place: 'Sample Tokyo',
  hero: true,
  caption: null,
}

const STOP = {
  id: 's1',
  albumSlug: 'sample-japan',
  name: 'Sample Tokyo',
  country: 'JP',
  start: '2025-04-02',
  end: '2025-04-05',
  center: [139.7, 35.7],
  pinned: false,
  photoIds: ['p1'],
}

const ALBUM = {
  slug: 'sample-japan',
  title: 'Sample Japan',
  start: '2025-04-02',
  end: '2025-04-12',
  days: 10,
  hasRoute: true,
  order: 1,
  countries: ['JP'],
  stopIds: ['s1'],
}

const VALID = {
  home: { name: 'Sample Home', coord: [138.6, -34.9] },
  albums: [ALBUM],
  stops: [STOP],
  photos: [PHOTO],
}

const withPhoto = (patch: object) => ({ ...VALID, photos: [{ ...PHOTO, ...patch }] })
const withStop = (patch: object) => ({ ...VALID, stops: [{ ...STOP, ...patch }] })
const withAlbum = (patch: object) => ({ ...VALID, albums: [{ ...ALBUM, ...patch }] })

describe('parseTravelData', () => {
  it('accepts a valid file', () => {
    expect(parseTravelData(VALID)).toEqual(VALID)
  })

  it('rejects a latitude out of range and names the photo', () => {
    const bad = withPhoto({ id: 'p1', coord: [139.7, 95] })
    expect(() => parseTravelData(bad)).toThrow(TravelDataError)
    expect(() => parseTravelData(bad)).toThrow(/p1/)
  })

  it('rejects a longitude out of range', () => {
    expect(() => parseTravelData(withPhoto({ coord: [181, 10] }))).toThrow(TravelDataError)
  })

  it('rejects a stop that lists a photo that does not exist', () => {
    expect(() => parseTravelData(withStop({ photoIds: ['nope'] }))).toThrow(/nope/)
  })

  it('rejects an album that lists a stop that does not exist', () => {
    expect(() => parseTravelData(withAlbum({ stopIds: ['nope'] }))).toThrow(/nope/)
  })

  it('rejects a lower-case or three-letter country code', () => {
    expect(() => parseTravelData(withPhoto({ country: 'jp' }))).toThrow(TravelDataError)
    expect(() => parseTravelData(withPhoto({ country: 'JPN' }))).toThrow(TravelDataError)
  })

  it('rejects a photo with no sources', () => {
    expect(() => parseTravelData(withPhoto({ sources: [] }))).toThrow(TravelDataError)
  })

  it('rejects duplicate photo ids', () => {
    const bad = { ...VALID, photos: [PHOTO, { ...PHOTO }] }
    expect(() => parseTravelData(bad)).toThrow(/duplicate/i)
  })

  it('rejects non-object input', () => {
    expect(() => parseTravelData(null)).toThrow(TravelDataError)
  })
})
