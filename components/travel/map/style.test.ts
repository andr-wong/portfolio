import { describe, expect, it } from 'vitest'
import {
  ACCENT,
  activeDotFilter,
  LAYER,
  litCountryFilter,
  MAP_PALETTE,
  routeTrim,
  SOURCE,
  travelStyle,
} from './style'

const ACCENT_LAYERS: readonly string[] = [LAYER.countries, LAYER.routes, LAYER.dots, LAYER.pulse]

describe('travelStyle', () => {
  it('uses the globe projection', () => {
    expect(travelStyle().projection).toMatchObject({ name: 'globe' })
  })

  it('uses no colour outside the palette', () => {
    const colours = JSON.stringify(travelStyle()).match(/#[0-9a-f]{6}\b|rgba?\([^)]*\)|hsla?\([^)]*\)/gi) ?? []
    expect(colours.length).toBeGreaterThan(0)
    for (const c of colours) expect(MAP_PALETTE).toContain(c.toLowerCase())
  })

  it('has no layer for roads shields, points of interest or transit', () => {
    for (const l of travelStyle().layers) expect(l.id).not.toMatch(/poi|shield|transit/)
  })

  it('the accent appears only on route, dot and lit-country layers', () => {
    const style = travelStyle()
    const withAccent = style.layers.filter((l) => JSON.stringify(l).includes(ACCENT)).map((l) => l.id)
    expect([...withAccent].sort()).toEqual([...ACCENT_LAYERS].sort())
    expect(JSON.stringify({ ...style, layers: [] })).not.toContain(ACCENT)
  })

  it('reads no vector source layer for roads, points of interest or transit', () => {
    for (const l of travelStyle().layers) {
      const sourceLayer = 'source-layer' in l ? l['source-layer'] : undefined
      expect(sourceLayer ?? '').not.toMatch(/road|poi|transit|structure|building/)
    }
  })

  it('declares every source its layers use', () => {
    const style = travelStyle()
    for (const l of style.layers) {
      if ('source' in l && typeof l.source === 'string') expect(style.sources).toHaveProperty(l.source)
    }
    expect(style.terrain?.source).toBe(SOURCE.dem)
    expect(style.sources).toHaveProperty(SOURCE.dem)
  })

  it('turns terrain and fog on and needs no sprite', () => {
    const style = travelStyle()
    expect(style.terrain?.exaggeration).toBeGreaterThan(0)
    expect(style.fog).toBeDefined()
    expect(style.sprite).toBeUndefined()
    for (const l of style.layers) expect(JSON.stringify(l)).not.toContain('icon-image')
  })

  it('starts with nothing lit, no route drawn and no active dot', () => {
    const style = travelStyle()
    const layer = (id: string) => style.layers.find((l) => l.id === id)
    expect(layer(LAYER.countries)).toMatchObject({ filter: litCountryFilter([]) })
    expect(layer(LAYER.pulse)).toMatchObject({ filter: activeDotFilter(null) })
    expect(layer(LAYER.routes)).toMatchObject({ paint: { 'line-trim-offset': routeTrim(0) } })
  })

  it('returns a fresh object each call', () => {
    expect(travelStyle()).not.toBe(travelStyle())
    expect(travelStyle()).toEqual(travelStyle())
  })

  it('route and dot sources are GeoJSON with line metrics on the route', () => {
    const style = travelStyle()
    expect(style.sources[SOURCE.routes]).toMatchObject({ type: 'geojson', lineMetrics: true })
    expect(style.sources[SOURCE.dots]).toMatchObject({ type: 'geojson' })
  })
})

describe('routeTrim', () => {
  it('hides everything past the progress share', () => {
    expect(routeTrim(0)).toEqual([0, 1])
    expect(routeTrim(0.25)).toEqual([0.25, 1])
    expect(routeTrim(1)).toEqual([1, 1])
  })

  it('clamps out-of-range and non-finite progress', () => {
    expect(routeTrim(-1)).toEqual([0, 1])
    expect(routeTrim(2)).toEqual([1, 1])
    expect(routeTrim(Number.NaN)).toEqual([0, 1])
  })
})

describe('litCountryFilter', () => {
  it('matches the given ISO codes and keeps the worldview filter', () => {
    const json = JSON.stringify(litCountryFilter(['JP', 'FR']))
    expect(json).toContain('"iso_3166_1"')
    expect(json).toContain('["JP","FR"]')
    expect(json).toContain('"worldview"')
  })

  it('does not share the input array', () => {
    const input = ['JP']
    const filter = JSON.stringify(litCountryFilter(input))
    input.push('FR')
    expect(filter).not.toContain('FR')
  })
})

describe('activeDotFilter', () => {
  it('matches only the given id', () => {
    expect(activeDotFilter('a')).toEqual(['==', ['get', 'id'], 'a'])
  })

  it('matches nothing without an id', () => {
    expect(activeDotFilter(null)).toEqual(['boolean', false])
  })
})
