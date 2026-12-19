import type { LngLat } from '../../../lib/travel/types'
import type { AlbumSettings, BuildInput, RawPhoto, Uploaded } from '../types'

/** Everything here is invented. The zone is an offshore point, not an address. */

type Shape = 'L' | 'P'

interface Spec {
  readonly id: string
  readonly album: string
  readonly at: string
  readonly coord: LngLat | null
  readonly country: string | null
  readonly place: string | null
  readonly shape: Shape
  readonly hero: boolean
  readonly caption?: string
}

const ASIA = 'Sample · Asia 2026'
const EUROPE = 'Sample · Europe 2024'
const ADELAIDE = 'Sample · Adelaide'

const TOKYO: LngLat = [139.6917, 35.6895]
const KYOTO: LngLat = [135.7681, 35.0116]
const SEOUL: LngLat = [126.978, 37.5665]
const TAIPEI: LngLat = [121.5654, 25.033]
const BANGKOK: LngLat = [100.5018, 13.7563]
const LISBON: LngLat = [-9.1393, 38.7223]
const ROME: LngLat = [12.4964, 41.9028]
const GLENELG: LngLat = [138.5159, -34.9803]
const HILLS: LngLat = [138.7, -35.0]
const CITY_CENTRE: LngLat = [138.6007, -34.9285]
const ZONE_CENTRE: LngLat = [138.45, -34.9]

const nudge = (c: LngLat, n: number): LngLat => [c[0] + n * 0.0013, c[1] - n * 0.0009]

const SPECS: readonly Spec[] = [
  { id: 'sample-001', album: ASIA, at: '2026-03-02T01:10:00Z', coord: nudge(TOKYO, 0), country: 'JP', place: 'Tokyo', shape: 'L', hero: true, caption: 'Sample caption: a crossing at dusk' },
  { id: 'sample-002', album: ASIA, at: '2026-03-02T05:40:00Z', coord: nudge(TOKYO, 1), country: 'JP', place: 'Tokyo', shape: 'P', hero: false },
  { id: 'sample-003', album: ASIA, at: '2026-03-03T02:20:00Z', coord: nudge(TOKYO, 2), country: 'JP', place: 'Tokyo', shape: 'L', hero: false },
  { id: 'sample-004', album: ASIA, at: '2026-03-03T08:00:00Z', coord: nudge(TOKYO, 3), country: 'JP', place: 'Tokyo', shape: 'P', hero: false },
  { id: 'sample-005', album: ASIA, at: '2026-03-09T03:00:00Z', coord: nudge(KYOTO, 0), country: 'JP', place: 'Kyoto', shape: 'L', hero: true, caption: 'Sample caption: lanterns after rain' },
  { id: 'sample-006', album: ASIA, at: '2026-03-09T06:30:00Z', coord: nudge(KYOTO, 1), country: 'JP', place: 'Kyoto', shape: 'P', hero: false },
  { id: 'sample-007', album: ASIA, at: '2026-03-10T01:45:00Z', coord: nudge(KYOTO, 2), country: 'JP', place: 'Kyoto', shape: 'L', hero: false },
  { id: 'sample-008', album: ASIA, at: '2026-03-20T04:00:00Z', coord: nudge(SEOUL, 0), country: 'KR', place: 'Seoul', shape: 'P', hero: true },
  { id: 'sample-009', album: ASIA, at: '2026-03-20T09:10:00Z', coord: nudge(SEOUL, 1), country: 'KR', place: 'Seoul', shape: 'L', hero: false },
  { id: 'sample-010', album: ASIA, at: '2026-03-21T02:30:00Z', coord: nudge(SEOUL, 2), country: 'KR', place: 'Seoul', shape: 'L', hero: false },
  { id: 'sample-011', album: ASIA, at: '2026-04-01T03:15:00Z', coord: nudge(TAIPEI, 0), country: 'TW', place: 'Taipei', shape: 'L', hero: false, caption: 'Sample caption: a night market queue' },
  { id: 'sample-012', album: ASIA, at: '2026-04-01T07:50:00Z', coord: nudge(TAIPEI, 1), country: 'TW', place: 'Taipei', shape: 'P', hero: false },
  { id: 'sample-013', album: ASIA, at: '2026-04-02T05:05:00Z', coord: nudge(TAIPEI, 2), country: 'TW', place: 'Taipei', shape: 'L', hero: false },
  { id: 'sample-014', album: ASIA, at: '2026-04-15T02:00:00Z', coord: nudge(BANGKOK, 0), country: 'TH', place: 'Bangkok', shape: 'L', hero: true },
  { id: 'sample-015', album: ASIA, at: '2026-04-15T06:20:00Z', coord: nudge(BANGKOK, 1), country: 'TH', place: 'Bangkok', shape: 'P', hero: false },
  { id: 'sample-016', album: ASIA, at: '2026-04-16T03:40:00Z', coord: nudge(BANGKOK, 2), country: 'TH', place: 'Bangkok', shape: 'L', hero: false },
  { id: 'sample-017', album: ASIA, at: '2026-04-16T10:00:00Z', coord: nudge(BANGKOK, 3), country: 'TH', place: 'Bangkok', shape: 'P', hero: false },
  { id: 'sample-018', album: EUROPE, at: '2024-06-05T10:00:00Z', coord: nudge(LISBON, 0), country: 'PT', place: 'Lisbon', shape: 'L', hero: true, caption: 'Sample caption: a tram on a hill' },
  { id: 'sample-019', album: EUROPE, at: '2024-06-05T15:00:00Z', coord: nudge(LISBON, 1), country: 'PT', place: 'Lisbon', shape: 'P', hero: false },
  { id: 'sample-020', album: EUROPE, at: '2024-06-06T09:30:00Z', coord: nudge(LISBON, 2), country: 'PT', place: 'Lisbon', shape: 'L', hero: false },
  { id: 'sample-021', album: EUROPE, at: '2024-06-14T11:00:00Z', coord: nudge(ROME, 0), country: 'IT', place: 'Rome', shape: 'P', hero: true },
  { id: 'sample-022', album: EUROPE, at: '2024-06-14T16:20:00Z', coord: nudge(ROME, 1), country: 'IT', place: 'Rome', shape: 'L', hero: false },
  { id: 'sample-023', album: EUROPE, at: '2024-06-15T08:45:00Z', coord: nudge(ROME, 2), country: 'IT', place: 'Rome', shape: 'L', hero: false },
  { id: 'sample-024', album: ADELAIDE, at: '2025-01-10T07:00:00Z', coord: nudge(GLENELG, 0), country: 'AU', place: 'Glenelg', shape: 'L', hero: true, caption: 'Sample caption: the jetty at golden hour' },
  { id: 'sample-025', album: ADELAIDE, at: '2025-01-10T09:30:00Z', coord: nudge(GLENELG, 1), country: 'AU', place: 'Glenelg', shape: 'P', hero: false },
  { id: 'sample-026', album: ADELAIDE, at: '2025-01-14T00:30:00Z', coord: nudge(HILLS, 0), country: 'AU', place: 'Adelaide Hills', shape: 'L', hero: false },
  { id: 'sample-027', album: ADELAIDE, at: '2025-01-14T03:10:00Z', coord: nudge(HILLS, 1), country: 'AU', place: 'Adelaide Hills', shape: 'P', hero: true },
  { id: 'sample-zone', album: ADELAIDE, at: '2025-01-18T02:00:00Z', coord: [ZONE_CENTRE[0] + 0.0004, ZONE_CENTRE[1]], country: 'AU', place: 'Adelaide', shape: 'L', hero: true, caption: 'Sample caption: pinned to the city centre' },
  { id: 'sample-noloc', album: ADELAIDE, at: '2025-01-20T04:00:00Z', coord: null, country: null, place: null, shape: 'P', hero: false },
  // Inside the zone with a place name of its own, standing in for a street or suburb. The build must publish the city name instead.
  { id: 'sample-zone-street', album: ADELAIDE, at: '2025-01-18T05:00:00Z', coord: [ZONE_CENTRE[0] + 0.0005, ZONE_CENTRE[1] - 0.0003], country: 'AU', place: 'Sample Private Lane', shape: 'P', hero: false },
]

const SIZES: Record<Shape, { width: number; height: number }> = {
  L: { width: 1200, height: 800 },
  P: { width: 800, height: 1200 },
}

const TINTS: readonly string[] = ['#c2410c', '#0f766e', '#1d4ed8', '#7c3aed', '#be185d', '#4d7c0f', '#a16207']

const toRaw = (s: Spec): RawPhoto => ({
  id: s.id,
  albumName: s.album,
  takenAt: s.at,
  coord: s.coord,
  country: s.country,
  place: s.place,
  caption: s.caption ?? null,
  ...SIZES[s.shape],
})

const placeholderFor = (tint: string): string =>
  `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="8" height="8"><rect width="8" height="8" fill="${tint}"/></svg>`)}`

const uploadedFor = (s: Spec, tint: string): Uploaded => ({
  sources: [{ width: SIZES[s.shape].width, url: `/travel/sample/${s.id}.svg` }],
  placeholder: placeholderFor(tint),
})

const ALBUMS: readonly AlbumSettings[] = [
  { albumName: ASIA, slug: 'sample-asia-2026', order: 1, hasRoute: true, days: 53 },
  { albumName: EUROPE, slug: 'sample-europe-2024', order: 2, hasRoute: true, days: null },
  { albumName: ADELAIDE, slug: 'sample-adelaide', order: 3, hasRoute: false, days: null },
]

export const SAMPLE_TINTS: Readonly<Record<string, string>> = Object.fromEntries(
  SPECS.map((s, i) => [s.id, TINTS[i % TINTS.length]]),
)

export const SAMPLE: BuildInput = {
  raw: SPECS.map(toRaw),
  albums: ALBUMS,
  zones: [{ center: ZONE_CENTRE, radiusM: 300 }],
  home: { name: 'Adelaide', coord: CITY_CENTRE },
  heroIds: new Set(SPECS.filter((s) => s.hero).map((s) => s.id)),
  placeOverrides: {},
  uploaded: Object.fromEntries(SPECS.map((s) => [s.id, uploadedFor(s, SAMPLE_TINTS[s.id])])),
}
