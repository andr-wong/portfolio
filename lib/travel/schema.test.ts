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

  it('rejects a photo whose stop does not exist', () => {
    expect(() => parseTravelData(withPhoto({ stopId: 'ghost-stop' }))).toThrow(/photo "p1".*ghost-stop/)
  })

  it('rejects a photo that its stop does not list', () => {
    expect(() => parseTravelData(withStop({ photoIds: [] }))).toThrow(/photo "p1".*"s1"/)
  })

  it('rejects a photo whose album does not exist', () => {
    expect(() => parseTravelData(withPhoto({ albumSlug: 'ghost-album' }))).toThrow(/ghost-album/)
  })

  it('rejects a stop whose album does not exist', () => {
    expect(() => parseTravelData(withStop({ albumSlug: 'ghost-album' }))).toThrow(/stop "s1".*ghost-album/)
  })

  it('rejects a stop that its album does not list', () => {
    expect(() => parseTravelData(withAlbum({ stopIds: [] }))).toThrow(/stop "s1".*"sample-japan"/)
  })

  it('rejects an unparseable photo date and names the photo', () => {
    expect(() => parseTravelData(withPhoto({ takenAt: 'not a date' }))).toThrow(/photo "p1".*takenAt/)
  })

  it('rejects an unparseable stop or album date', () => {
    expect(() => parseTravelData(withStop({ start: 'not a date' }))).toThrow(/stop "s1".*start/)
    expect(() => parseTravelData(withStop({ end: 'soon' }))).toThrow(/stop "s1".*end/)
    expect(() => parseTravelData(withAlbum({ start: 'x' }))).toThrow(/album "sample-japan".*start/)
    expect(() => parseTravelData(withAlbum({ end: 'x' }))).toThrow(/album "sample-japan".*end/)
  })

  it('rejects non-finite coordinates', () => {
    expect(() => parseTravelData(withPhoto({ coord: [Number.NaN, 10] }))).toThrow(TravelDataError)
    expect(() => parseTravelData(withPhoto({ coord: [10, Number.POSITIVE_INFINITY] }))).toThrow(TravelDataError)
    expect(() => parseTravelData(withStop({ center: [Number.NEGATIVE_INFINITY, 0] }))).toThrow(TravelDataError)
    expect(() => parseTravelData({ ...VALID, home: { name: 'h', coord: [Number.NaN, 0] } })).toThrow(TravelDataError)
  })

  it('rejects a coordinate with more than 3 decimals and names the record', () => {
    expect(() => parseTravelData(withPhoto({ coord: [139.7012, 35.7] }))).toThrow(/photos "p1" at coord.*3 decimal/)
    expect(() => parseTravelData(withStop({ center: [139.7, 35.70001] }))).toThrow(/stops "s1" at center/)
    expect(() => parseTravelData({ ...VALID, home: { name: 'h', coord: [138.6007, -34.9] } })).toThrow(/home.coord/)
    expect(() => parseTravelData(withPhoto({ coord: [139.701, -35.123] }))).not.toThrow()
  })

  it('rejects sources that are not in strictly ascending width order', () => {
    const descending = [
      { width: 1600, url: '/travel/p1-1600.jpg' },
      { width: 640, url: '/travel/p1-640.jpg' },
    ]
    const repeated = [
      { width: 640, url: '/travel/a.jpg' },
      { width: 640, url: '/travel/b.jpg' },
    ]
    expect(() => parseTravelData(withPhoto({ sources: descending }))).toThrow(/photos "p1" at sources.*ascending/)
    expect(() => parseTravelData(withPhoto({ sources: repeated }))).toThrow(/ascending/)
  })

  it("rejects a photo whose album is not its stop's album", () => {
    const other = { ...ALBUM, slug: 'sample-other', stopIds: [] }
    const bad = { ...VALID, albums: [ALBUM, other], photos: [{ ...PHOTO, albumSlug: 'sample-other' }] }
    expect(() => parseTravelData(bad)).toThrow(/photo "p1" names album "sample-other" but its stop "s1" is in "sample-japan"/)
  })

  it('rejects non-object input', () => {
    expect(() => parseTravelData(null)).toThrow(TravelDataError)
  })
})
