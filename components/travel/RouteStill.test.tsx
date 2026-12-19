import { describe, expect, it } from 'vitest'
import { renderToStaticMarkup } from 'react-dom/server'
import type { LngLat } from '@/lib/travel/types'
import RouteStill from './RouteStill'

const xs = (html: string): number[] => {
  const points = /points="([^"]+)"/.exec(html)![1]
  return points.split(' ').map((p) => Number(p.split(',')[0]))
}

describe('RouteStill', () => {
  it('draws a route across the 180° meridian the short way', () => {
    // 170 -> -170 -> 175: going east over 180 the middle point is the furthest east, not the furthest west.
    const route: LngLat[] = [[170, 0], [-170, 5], [175, 10]]
    const [first, middle, last] = xs(renderToStaticMarkup(<RouteStill routes={[route]} />))
    expect(middle).toBeGreaterThan(last)
    expect(last).toBeGreaterThan(first)
  })
})
