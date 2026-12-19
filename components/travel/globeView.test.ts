import { describe, expect, it } from 'vitest'
import { albumRoute, allCountries } from '@/lib/travel/atlas'
import { getTravelData } from '@/lib/travel/load'
import { albumsForCountry, globeView } from './globeView'

const data = getTravelData()
const bySlug = (slug: string) => data.albums.find((a) => a.slug === slug)!

describe('globeView', () => {
  it('with no highlight lights every country and draws no route', () => {
    const view = globeView(data, null)
    expect(view.countries).toEqual(allCountries(data))
    expect(view.routes).toEqual([])
    expect(view.dots).toEqual([])
    expect(view.activeDotId).toBeNull()
  })

  it('with an album highlighted lights only its countries and draws only its route at full progress', () => {
    const asia = bySlug('sample-asia-2026')
    const view = globeView(data, asia.slug)
    expect(view.countries).toEqual(asia.countries)
    expect(view.routes).toEqual([albumRoute(asia, data)])
    expect(view.routeProgress).toBe(1)
  })

  it('the Adelaide sample has no route', () => {
    const adelaide = bySlug('sample-adelaide')
    const view = globeView(data, adelaide.slug)
    expect(view.countries).toEqual(adelaide.countries)
    expect(view.routes).toEqual([])
  })

  it('treats an unknown slug as no highlight', () => {
    expect(globeView(data, 'nope')).toEqual(globeView(data, null))
  })

  it('does not mutate the data', () => {
    const before = JSON.stringify(data)
    globeView(data, 'sample-asia-2026')
    expect(JSON.stringify(data)).toBe(before)
  })
})

describe('albumsForCountry', () => {
  it('("JP") is the Asia sample; ("ZZ") is []', () => {
    expect(albumsForCountry(data, 'JP').map((a) => a.slug)).toEqual(['sample-asia-2026'])
    expect(albumsForCountry(data, 'ZZ')).toEqual([])
  })
})
