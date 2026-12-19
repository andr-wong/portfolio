import { describe, expect, it } from 'vitest'
import { albumRoute } from '@/lib/travel/atlas'
import { getAlbum, getTravelData } from '@/lib/travel/load'
import { buildTimeline, storyStateAt } from '@/lib/travel/timeline'
import { HOME_DOT_ID, storyMapView } from './storyView'

const data = getTravelData()
const asia = getAlbum('sample-asia-2026')!
const timeline = buildTimeline(asia, data)

describe('storyMapView', () => {
  it('lights only the album’s countries and draws its route at the state’s progress', () => {
    const state = storyStateAt(timeline, 0.3)
    const view = storyMapView(asia, data, state)
    expect(view.countries).toEqual(asia.countries)
    expect(view.routes).toEqual([albumRoute(asia, data)])
    expect(view.routeProgress).toBe(state.routeProgress)
    expect(state.routeProgress).toBeGreaterThan(0)
  })

  it('has one dot per stop, plus home for an album with a route, and marks the current stop active', () => {
    const travel = timeline.segments.find((s) => s.kind === 'travel')!
    const state = storyStateAt(timeline, (travel.start + travel.end) / 2)
    const view = storyMapView(asia, data, state)
    expect(view.dots.map((d) => d.id)).toEqual([HOME_DOT_ID, ...asia.stopIds])
    expect(view.dots[0].coord).toEqual(data.home.coord)
    for (const dot of view.dots.slice(1)) {
      expect(dot.coord).toEqual(data.stops.find((s) => s.id === dot.id)!.center)
    }
    expect(view.activeDotId).toBe(state.stopId)
    expect(view.activeDotId).not.toBeNull()
  })

  it('keeps the dot pulsing while a photo opens from it', () => {
    const photo = timeline.segments.find((s) => s.kind === 'photo')!
    const state = storyStateAt(timeline, photo.start + (photo.end - photo.start) * 0.1)
    expect(state.open).toBeGreaterThan(0)
    expect(state.open).toBeLessThan(1)
    expect(storyMapView(asia, data, state).activeDotId).toBe(state.stopId)
  })

  it('stops the pulse while a photo fills the screen', () => {
    const photo = timeline.segments.find((s) => s.kind === 'photo')!
    const state = storyStateAt(timeline, (photo.start + photo.end) / 2)
    expect(state.open).toBe(1)
    expect(storyMapView(asia, data, state).activeDotId).toBeNull()
  })

  it('has no active dot and no progress at the start', () => {
    const view = storyMapView(asia, data, storyStateAt(timeline, 0))
    expect(view.activeDotId).toBeNull()
    expect(view.routeProgress).toBe(0)
  })

  it('draws no route for an album without one', () => {
    const home = data.albums.find((a) => !a.hasRoute)!
    const view = storyMapView(home, data, storyStateAt(buildTimeline(home, data), 0.5))
    expect(view.routes).toEqual([])
    expect(view.dots.map((d) => d.id)).toEqual(home.stopIds)
  })

  it('never pulses the home dot, at any point in the story', () => {
    expect(asia.stopIds).not.toContain(HOME_DOT_ID)
    for (let i = 0; i <= 200; i += 1) {
      expect(storyMapView(asia, data, storyStateAt(timeline, i / 200)).activeDotId).not.toBe(HOME_DOT_ID)
    }
  })

  it('builds the route and dots once per album; only progress and the active dot change per frame', () => {
    const a = storyMapView(asia, data, storyStateAt(timeline, 0.2))
    const b = storyMapView(asia, data, storyStateAt(timeline, 0.4))
    expect(b.routes).toBe(a.routes)
    expect(b.dots).toBe(a.dots)
    expect(b.countries).toBe(a.countries)
    expect(b.routeProgress).not.toBe(a.routeProgress)
  })
})
