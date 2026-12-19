import { describe, expect, it } from 'vitest'
import { haversineM } from './geo'
import { getAlbum, getTravelData } from './load'
import {
  buildTimeline,
  OPEN_RAMP,
  SCREENS,
  STOP_PITCH,
  storyStateAt,
  ZOOM,
  type Segment,
  type Timeline,
} from './timeline'
import type { Album, LngLat, Photo, Stop, TravelData } from './types'

const timelineFor = (slug: string): Timeline =>
  buildTimeline(getAlbum(slug)!, getTravelData())
const asia = (): Timeline => timelineFor('sample-asia-2026')

type PhotoSegment = Extract<Segment, { kind: 'photo' }>
const photoSegments = (t: Timeline): PhotoSegment[] =>
  t.segments.filter((s): s is PhotoSegment => s.kind === 'photo')
const firstPhotoSegment = (t: Timeline): PhotoSegment => photoSegments(t)[0]
const samples = (n: number): number[] => Array.from({ length: n + 1 }, (_, i) => i / n)
const mid = (s: Segment): number => (s.start + s.end) / 2

interface StopSpec {
  readonly center: LngLat
  readonly heroes: number
  readonly pinned?: boolean
}

/** Builds a one-album TravelData inline so edge cases do not depend on the sample file. */
function makeData(specs: readonly StopSpec[], hasRoute = true): { album: Album; data: TravelData } {
  const stops: Stop[] = specs.map((spec, i) => ({
    id: `t-${i}`,
    albumSlug: 't',
    name: `Stop ${i}`,
    country: 'JP',
    start: '2026-01-01T00:00:00Z',
    end: '2026-01-02T00:00:00Z',
    center: spec.center,
    pinned: spec.pinned ?? false,
    photoIds: Array.from({ length: spec.heroes }, (_, j) => `t-${i}-p${j}`),
  }))
  const photos: Photo[] = stops.flatMap((stop, i) =>
    stop.photoIds.map((id, j) => ({
      id,
      albumSlug: 't',
      stopId: stop.id,
      sources: [{ width: 800, url: `/${id}.jpg` }],
      width: 800,
      height: 600,
      placeholder: 'data:image/png;base64,AA==',
      takenAt: `2026-01-01T0${j}:00:00Z`,
      coord: specs[i].center,
      pinned: false,
      country: 'JP',
      place: 'Somewhere',
      hero: true,
      caption: null,
    })),
  )
  const album: Album = {
    slug: 't',
    title: 'Sample · T',
    start: '2026-01-01T00:00:00Z',
    end: '2026-01-02T00:00:00Z',
    days: null,
    hasRoute,
    order: 1,
    countries: ['JP'],
    stopIds: stops.map((s) => s.id),
  }
  return { album, data: { home: { name: 'Home', coord: [138.6, -34.9] }, albums: [album], stops, photos } }
}

const build = (specs: readonly StopSpec[], hasRoute = true): Timeline => {
  const { album, data } = makeData(specs, hasRoute)
  return buildTimeline(album, data)
}

const finiteCamera = (c: { center: LngLat; zoom: number; pitch: number; bearing: number }): boolean =>
  [...c.center, c.zoom, c.pitch, c.bearing].every(Number.isFinite)

describe('segments', () => {
  it('are contiguous from 0 to 1', () => {
    const s = asia().segments
    expect(s[0].start).toBe(0)
    expect(s.at(-1)!.end).toBe(1)
    s.slice(1).forEach((seg, i) => expect(seg.start).toBeCloseTo(s[i].end, 10))
  })

  it('starts with intro and ends with outro', () => {
    const s = asia().segments
    expect(s[0].kind).toBe('intro')
    expect(s.at(-1)!.kind).toBe('outro')
  })

  it('gives a stop without heroes no segments', () => {
    const taipei = getTravelData().stops.find((s) => s.name === 'Taipei')!
    const t = asia()
    expect(JSON.stringify(t.segments)).not.toContain(taipei.id)
    expect(t.cameras[taipei.id]).toBeUndefined()
    expect(t.route).toContainEqual(taipei.center)
  })

  it('puts one travel before each stop followed by its photos with first and last marked', () => {
    const s = asia().segments
    s.forEach((seg, i) => {
      if (seg.kind === 'travel') expect(s[i + 1].kind).toBe('photo')
    })
    const byStop = Map.groupBy(photoSegments(asia()), (p) => p.stopId)
    for (const group of byStop.values()) {
      expect(group.map((p) => p.first)).toEqual(group.map((_, i) => i === 0))
      expect(group.map((p) => p.last)).toEqual(group.map((_, i) => i === group.length - 1))
    }
  })

  it('screens is the sum of segment lengths', () => {
    const t = asia()
    const expected = t.segments.reduce(
      (sum, s) => sum + (s.kind === 'photo' ? SCREENS.photo : SCREENS[s.kind]),
      0,
    )
    expect(t.screens).toBeCloseTo(expected, 10)
    t.segments.forEach((s) =>
      expect((s.end - s.start) * t.screens).toBeCloseTo(SCREENS[s.kind], 10),
    )
  })
})

describe('storyStateAt', () => {
  it('at progress 0 and 1 the camera is the globe camera with no photo', () => {
    for (const p of [0, 1]) {
      const st = storyStateAt(asia(), p)
      expect(st.camera).toEqual(asia().globe)
      expect(st.photoId).toBeNull()
    }
  })

  it('in the middle of a photo segment the photo is fully open and the map is in the corner', () => {
    const seg = firstPhotoSegment(asia())
    const st = storyStateAt(asia(), mid(seg))
    expect(st.open).toBe(1)
    expect(st.mapMode).toBe('corner')
    expect(st.photoId).toBe(seg.photoId)
    expect(st.stopId).toBe(seg.stopId)
  })

  it('the first photo of a stop is closed at the very start of its segment', () => {
    const seg = firstPhotoSegment(asia())
    const st = storyStateAt(asia(), seg.start)
    expect(st.open).toBe(0)
    expect(st.mapMode).toBe('full')
  })

  it('opens over the first OPEN_RAMP and closes over the last', () => {
    const seg = firstPhotoSegment(asia())
    const len = seg.end - seg.start
    expect(storyStateAt(asia(), seg.start + len * OPEN_RAMP * 0.5).open).toBeCloseTo(0.5, 6)
    expect(storyStateAt(asia(), seg.start + len * OPEN_RAMP).open).toBe(1)
    const last = photoSegments(asia()).find((p) => p.last)!
    const llen = last.end - last.start
    expect(storyStateAt(asia(), last.end - llen * OPEN_RAMP * 0.5).open).toBeCloseTo(0.5, 6)
    expect(storyStateAt(asia(), last.end - 1e-9).open).toBeCloseTo(0, 6)
  })

  it('keeps a middle photo of a stop open from its start to its end', () => {
    const t = build([{ center: [10, 10], heroes: 3 }])
    const middle = photoSegments(t).find((p) => !p.first && !p.last)!
    expect(storyStateAt(t, middle.start).open).toBe(1)
    expect(storyStateAt(t, middle.end - 1e-9).open).toBe(1)
  })

  it('the camera does not move during a stop’s photo segments', () => {
    const t = asia()
    const byStop = Map.groupBy(photoSegments(t), (p) => p.stopId)
    for (const [stopId, group] of byStop) {
      const rest = t.cameras[stopId]
      expect(rest.pitch).toBe(STOP_PITCH)
      expect(rest.zoom).toBe(ZOOM.stop)
      for (const seg of group) {
        for (const f of [0, 0.3, 0.7, 0.999]) {
          expect(storyStateAt(t, seg.start + (seg.end - seg.start) * f).camera).toEqual(rest)
        }
      }
    }
  })

  it('a pinned stop never zooms past ZOOM.pinned', () => {
    const t = timelineFor('sample-adelaide')
    const pinned = new Set(getTravelData().stops.filter((s) => s.pinned).map((s) => s.id))
    const atPinned = photoSegments(t).filter((p) => pinned.has(p.stopId))
    expect(atPinned.length).toBeGreaterThan(0)
    for (const p of samples(400)) {
      const st = storyStateAt(t, p)
      if (st.kind === 'photo' && st.stopId && pinned.has(st.stopId)) {
        expect(st.camera.zoom).toBeLessThanOrEqual(ZOOM.pinned)
      }
    }
    for (const id of pinned) if (t.cameras[id]) expect(t.cameras[id].zoom).toBe(ZOOM.pinned)
  })

  it('routeProgress never decreases as progress increases and ends at 1', () => {
    for (const slug of ['sample-asia-2026', 'sample-europe-2024']) {
      const t = timelineFor(slug)
      const values = samples(200).map((p) => storyStateAt(t, p).routeProgress)
      values.slice(1).forEach((v, i) => expect(v).toBeGreaterThanOrEqual(values[i]))
      expect(values[0]).toBe(0)
      expect(values.at(-1)).toBe(1)
    }
  })

  it('routeProgress counts a heroless stop passed on the way', () => {
    const t = asia()
    const { route } = t
    const legs = route.slice(1).map((p, i) => haversineM(route[i], p))
    const total = legs.reduce((a, b) => a + b, 0)
    const stops = getTravelData().stops.filter((s) => s.albumSlug === 'sample-asia-2026')
    const arrivals = t.segments
      .filter((s) => s.kind === 'travel')
      .map((s) => storyStateAt(t, s.end - 1e-9).routeProgress)
    const staged = stops.filter((s) => t.cameras[s.id])
    expect(arrivals).toHaveLength(staged.length)
    staged.forEach((stop, i) => {
      const vertex = stops.indexOf(stop) + 1
      const expected = legs.slice(0, vertex).reduce((a, b) => a + b, 0) / total
      expect(arrivals[i]).toBeCloseTo(expected, 6)
    })
    expect(stops.length).toBeGreaterThan(staged.length)
  })

  it('is a pure function of progress', () => {
    const t = asia()
    expect(storyStateAt(t, 0.4)).toEqual(storyStateAt(t, 0.4))
  })

  it('clamps progress below 0, above 1 and NaN', () => {
    const t = asia()
    expect(storyStateAt(t, -3)).toEqual(storyStateAt(t, 0))
    expect(storyStateAt(t, 9)).toEqual(storyStateAt(t, 1))
    expect(storyStateAt(t, Infinity)).toEqual(storyStateAt(t, 1))
    expect(storyStateAt(t, NaN)).toEqual(storyStateAt(t, 0))
  })
})

describe('camera motion', () => {
  it('is continuous at every segment boundary', () => {
    const t = asia()
    t.segments.slice(1).forEach((seg, i) => {
      const before = storyStateAt(t, seg.start - 1e-9).camera
      const after = storyStateAt(t, seg.start).camera
      expect(before.center[0]).toBeCloseTo(after.center[0], 5)
      expect(before.center[1]).toBeCloseTo(after.center[1], 5)
      expect(before.zoom).toBeCloseTo(after.zoom, 5)
      expect(before.pitch).toBeCloseTo(after.pitch, 5)
      expect(before.bearing).toBeCloseTo(after.bearing, 5)
      expect(t.segments[i].end).toBe(seg.start)
    })
  })

  it('eases within a travel segment rather than moving linearly', () => {
    const t = asia()
    const travel = t.segments.find((s) => s.kind === 'travel')!
    const len = travel.end - travel.start
    const from = storyStateAt(t, travel.start).camera
    const to = storyStateAt(t, travel.end).camera
    const quarter = storyStateAt(t, travel.start + len * 0.1).camera
    const travelled = Math.abs(quarter.center[0] - from.center[0]) / Math.abs(to.center[0] - from.center[0])
    expect(travelled).toBeLessThan(0.1)
  })

  it('zooms out mid-flight on a long hop and back in', () => {
    const t = asia()
    const hops = t.segments.filter((s) => s.kind === 'travel').slice(1)
    for (const hop of hops) {
      const start = storyStateAt(t, hop.start).camera.zoom
      const middle = storyStateAt(t, mid(hop)).camera.zoom
      const end = storyStateAt(t, hop.end - 1e-9).camera.zoom
      expect(middle).toBeLessThan(Math.min(start, end))
      expect(middle).toBeGreaterThanOrEqual(ZOOM.globe)
    }
  })

  it('stays finite and inside zoom bounds everywhere', () => {
    for (const slug of ['sample-asia-2026', 'sample-europe-2024', 'sample-adelaide']) {
      for (const p of samples(300)) {
        const c = storyStateAt(timelineFor(slug), p).camera
        expect(finiteCamera(c)).toBe(true)
        expect(c.zoom).toBeGreaterThanOrEqual(ZOOM.globe)
        expect(c.zoom).toBeLessThanOrEqual(ZOOM.stop)
      }
    }
  })

  it('takes the short way round the 180° meridian', () => {
    const t = build([
      { center: [179, 0], heroes: 1 },
      { center: [-179, 0], heroes: 1 },
    ])
    const hop = t.segments.filter((s) => s.kind === 'travel')[1]
    const lng = storyStateAt(t, mid(hop)).camera.center[0]
    expect(Math.abs(lng)).toBeGreaterThan(178)
    expect(Math.abs(t.globe.center[0])).toBeGreaterThan(178)
  })
})

describe('edge cases', () => {
  it('an album with no hero photos is intro then outro, with finite numbers throughout', () => {
    const t = build([{ center: [10, 10], heroes: 0 }, { center: [20, 20], heroes: 0 }])
    expect(t.segments.map((s) => s.kind)).toEqual(['intro', 'outro'])
    expect(t.screens).toBe(SCREENS.intro + SCREENS.outro)
    for (const p of samples(50)) {
      const st = storyStateAt(t, p)
      expect(finiteCamera(st.camera)).toBe(true)
      expect(Number.isFinite(st.routeProgress)).toBe(true)
      expect(st.photoId).toBeNull()
    }
    expect(storyStateAt(t, 1).routeProgress).toBe(1)
  })

  it('an album with no stops is finite and centred on home', () => {
    const t = build([])
    expect(t.globe.center).toEqual([138.6, -34.9])
    for (const p of samples(20)) expect(finiteCamera(storyStateAt(t, p).camera)).toBe(true)
  })

  it('an album with a single stop and a single hero works', () => {
    const t = build([{ center: [2.35, 48.85], heroes: 1 }])
    expect(t.segments.map((s) => s.kind)).toEqual(['intro', 'travel', 'photo', 'outro'])
    expect(finiteCamera(t.globe)).toBe(true)
    expect(t.globe.center).toEqual([2.35, 48.85])
    const photo = t.segments[2] as PhotoSegment
    expect(photo.first && photo.last).toBe(true)
    expect(storyStateAt(t, photo.start).open).toBe(0)
    expect(storyStateAt(t, mid(photo)).open).toBe(1)
    expect(storyStateAt(t, photo.end - 1e-9).open).toBeCloseTo(0, 6)
    for (const p of samples(100)) expect(finiteCamera(storyStateAt(t, p).camera)).toBe(true)
    expect(storyStateAt(t, 1).routeProgress).toBe(1)
  })

  it('an album without a route has an empty route and routeProgress 0', () => {
    const t = timelineFor('sample-adelaide')
    expect(t.route).toEqual([])
    samples(100).forEach((p) => expect(storyStateAt(t, p).routeProgress).toBe(0))
  })

  it('two consecutive stops with identical centres keep routeProgress right and non-decreasing', () => {
    const t = build([
      { center: [10, 10], heroes: 1, pinned: true },
      { center: [10, 10], heroes: 1, pinned: true },
      { center: [30, 40], heroes: 1 },
    ])
    const route = t.route
    const legs = route.slice(1).map((p, i) => haversineM(route[i], p))
    const total = legs.reduce((a, b) => a + b, 0)
    const share = (vertex: number): number =>
      legs.slice(0, vertex).reduce((a, b) => a + b, 0) / total
    expect(t.routeShares['t-0']).toBeCloseTo(share(1), 10)
    expect(t.routeShares['t-1']).toBeCloseTo(share(2), 10)
    expect(t.routeShares['t-2']).toBeCloseTo(share(3), 10)
    expect(t.routeShares['t-1']).toBe(t.routeShares['t-0'])
    const arrivals = t.segments
      .filter((s) => s.kind === 'travel')
      .map((s) => storyStateAt(t, s.end - 1e-9).routeProgress)
    arrivals.forEach((a, i) => expect(a).toBeCloseTo(t.routeShares[`t-${i}`], 6))
    const values = samples(300).map((p) => storyStateAt(t, p).routeProgress)
    values.slice(1).forEach((v, i) => expect(v).toBeGreaterThanOrEqual(values[i]))
    expect(values.at(-1)).toBe(1)
  })

  it('has no route shares without a route', () => {
    expect(timelineFor('sample-adelaide').routeShares).toEqual({})
  })

  it('does not mutate the timeline', () => {
    const t = asia()
    const snapshot = JSON.stringify(t)
    samples(50).forEach((p) => storyStateAt(t, p))
    expect(JSON.stringify(t)).toBe(snapshot)
  })
})
