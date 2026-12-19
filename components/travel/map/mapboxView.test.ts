import { describe, expect, it } from 'vitest'
import type { Camera } from '@/lib/travel/timeline'
import type { MapView } from './MapPort'
import {
  cameraOptions,
  dotsData,
  describeMapError,
  errorStatus,
  isFatalMapError,
  pulseAt,
  PULSE_PERIOD_MS,
  routesData,
  sameCamera,
  viewChanges,
} from './mapboxView'

const VIEW: MapView = {
  countries: ['JP'],
  routes: [
    [
      [139.7, 35.7],
      [135.5, 34.7],
    ],
  ],
  routeProgress: 0.5,
  dots: [{ id: 'a', coord: [139.7, 35.7] }],
  activeDotId: 'a',
}

const CAMERA: Camera = { center: [139.7, 35.7], zoom: 3, pitch: 20, bearing: 10 }

describe('routesData', () => {
  it('makes one line feature per route with copied coordinates', () => {
    const data = routesData(VIEW.routes)
    expect(data.type).toBe('FeatureCollection')
    expect(data.features).toHaveLength(1)
    expect(data.features[0].geometry).toEqual({ type: 'LineString', coordinates: [[139.7, 35.7], [135.5, 34.7]] })
    expect(data.features[0].geometry.coordinates[0]).not.toBe(VIEW.routes[0][0])
  })

  it('draws a route across the 180° meridian the short way', () => {
    const data = routesData([[[179, 0], [-179, 1]]])
    expect(data.features[0].geometry.coordinates).toEqual([[179, 0], [181, 1]])
  })

  it('drops routes with fewer than two points', () => {
    expect(routesData([[[1, 2]], []]).features).toHaveLength(0)
  })
})

describe('dotsData', () => {
  it('makes one point feature per dot carrying its id', () => {
    const data = dotsData(VIEW.dots)
    expect(data.features).toEqual([
      { type: 'Feature', properties: { id: 'a' }, geometry: { type: 'Point', coordinates: [139.7, 35.7] } },
    ])
  })
})

describe('cameraOptions', () => {
  it('maps every camera field', () => {
    expect(cameraOptions(CAMERA)).toEqual({ center: [139.7, 35.7], zoom: 3, pitch: 20, bearing: 10 })
  })
})

describe('sameCamera', () => {
  it('compares by value', () => {
    expect(sameCamera(CAMERA, { ...CAMERA, center: [139.7, 35.7] })).toBe(true)
    expect(sameCamera(CAMERA, { ...CAMERA, zoom: 3.01 })).toBe(false)
    expect(sameCamera(CAMERA, { ...CAMERA, center: [139.8, 35.7] })).toBe(false)
    expect(sameCamera(null, CAMERA)).toBe(false)
  })
})

describe('viewChanges', () => {
  it('reports everything changed against no previous view', () => {
    expect(viewChanges(null, VIEW)).toEqual({
      countries: true,
      routes: true,
      progress: true,
      dots: true,
      active: true,
    })
  })

  it('reports nothing for an equal view, even when rebuilt', () => {
    const rebuilt: MapView = {
      ...VIEW,
      countries: [...VIEW.countries],
      routes: VIEW.routes.map((r) => r.map((p) => [p[0], p[1]] as const)),
      dots: VIEW.dots.map((d) => ({ ...d })),
    }
    expect(viewChanges(VIEW, rebuilt)).toEqual({
      countries: false,
      routes: false,
      progress: false,
      dots: false,
      active: false,
    })
  })

  it('reports only progress for a scroll frame', () => {
    expect(viewChanges(VIEW, { ...VIEW, routeProgress: 0.6 })).toEqual({
      countries: false,
      routes: false,
      progress: true,
      dots: false,
      active: false,
    })
  })

  it('notices each field', () => {
    expect(viewChanges(VIEW, { ...VIEW, countries: ['FR'] }).countries).toBe(true)
    expect(viewChanges(VIEW, { ...VIEW, routes: [] }).routes).toBe(true)
    expect(viewChanges(VIEW, { ...VIEW, dots: [{ id: 'a', coord: [0, 0] }] }).dots).toBe(true)
    expect(viewChanges(VIEW, { ...VIEW, dots: [{ id: 'b', coord: [139.7, 35.7] }] }).dots).toBe(true)
    expect(viewChanges(VIEW, { ...VIEW, activeDotId: null }).active).toBe(true)
  })
})

describe('pulseAt', () => {
  it('grows and fades over one period, then repeats', () => {
    const start = pulseAt(0)
    const late = pulseAt(PULSE_PERIOD_MS * 0.9)
    expect(late.radius).toBeGreaterThan(start.radius)
    expect(late.opacity).toBeLessThan(start.opacity)
    expect(pulseAt(PULSE_PERIOD_MS)).toEqual(start)
    expect(start.opacity).toBeLessThanOrEqual(1)
    expect(late.opacity).toBeGreaterThanOrEqual(0)
  })
})

describe('isFatalMapError', () => {
  it('before the first load, ends the map on a rejected token or a setup error with no HTTP status', () => {
    expect(isFatalMapError({ loaded: false, status: 401, fromTile: false })).toBe(true)
    expect(isFatalMapError({ loaded: false, status: 403, fromTile: true })).toBe(true)
    expect(isFatalMapError({ loaded: false, status: undefined, fromTile: false })).toBe(true)
  })

  it('before the first load, lets a failed glyph or tile request through, with or without a status', () => {
    expect(isFatalMapError({ loaded: false, status: 404, fromTile: false })).toBe(false)
    expect(isFatalMapError({ loaded: false, status: 500, fromTile: true })).toBe(false)
    expect(isFatalMapError({ loaded: false, status: undefined, fromTile: true })).toBe(false)
  })

  it('treats a rejected token as fatal after load', () => {
    expect(isFatalMapError({ loaded: true, status: 401, fromTile: true })).toBe(true)
    expect(isFatalMapError({ loaded: true, status: 403, fromTile: false })).toBe(true)
  })

  it('ignores a single failed tile, or anything without a status, after load', () => {
    expect(isFatalMapError({ loaded: true, status: 404, fromTile: true })).toBe(false)
    expect(isFatalMapError({ loaded: true, status: undefined, fromTile: false })).toBe(false)
  })
})

describe('errorStatus', () => {
  it('reads a positive HTTP status and nothing else', () => {
    expect(errorStatus(Object.assign(new Error('Forbidden'), { status: 403 }))).toBe(403)
    expect(errorStatus(Object.assign(new Error(''), { status: 0 }))).toBeUndefined()
    expect(errorStatus(new Error('style'))).toBeUndefined()
    expect(errorStatus(null)).toBeUndefined()
  })
})

describe('describeMapError', () => {
  it('gives the status and the message', () => {
    expect(describeMapError(Object.assign(new Error('Not Found'), { status: 404 }))).toBe('404 Not Found')
    expect(describeMapError(new Error('Style is not done loading'))).toBe('Style is not done loading')
  })

  it('never repeats an access token found in the message', () => {
    const error = new Error('Failed to fetch https://api.mapbox.com/v4/x.json?secure&access_token=pk.secret123&a=1')
    const described = describeMapError(error)
    expect(described).not.toContain('pk.secret123')
    expect(described).toContain('access_token=[redacted]&a=1')
  })

  it('says something even for an empty error', () => {
    expect(describeMapError(Object.assign(new Error(''), { status: 503 }))).toBe('503')
    expect(describeMapError(undefined)).toBe('unknown error')
  })
})
