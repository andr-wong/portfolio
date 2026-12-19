import { describe, expect, it } from 'vitest'
import { buildCsp } from './csp'

// Captured from next.config.ts before it was changed.
const CURRENT_SITE_POLICY =
  "default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data: https://github.com; font-src 'self'; connect-src 'self'; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'none'"

describe('buildCsp', () => {
  it('site policy is unchanged', () => {
    expect(buildCsp('site')).toBe(CURRENT_SITE_POLICY)
  })

  it('site policy never mentions the map provider', () => {
    expect(buildCsp('site')).not.toContain('mapbox')
    expect(buildCsp('site')).not.toContain('blob:')
  })

  it('travel policy allows Mapbox and blob workers and nothing wider', () => {
    const p = buildCsp('travel')
    expect(p).toContain('worker-src blob:')
    expect(p).toContain('child-src blob:')
    expect(p).toContain('https://api.mapbox.com')
    expect(p).not.toContain('*.com')
    expect(p).not.toMatch(/connect-src[^;]*\*(?!\.tiles\.mapbox\.com)/)
    expect(p).toContain("frame-ancestors 'none'")
    expect(p).toContain("object-src 'none'")
  })

  it('travel policy changes only the directives the map needs', () => {
    const directives = (p: string) => new Map(p.split('; ').map((d) => [d.split(' ')[0], d]))
    const site = directives(buildCsp('site'))
    const travel = directives(buildCsp('travel'))
    const changed = [...travel.keys()].filter((k) => site.get(k) !== travel.get(k)).sort()
    expect(changed).toEqual(['child-src', 'connect-src', 'img-src', 'worker-src'])
    expect(travel.get('img-src')).toBe("img-src 'self' data: blob: https://github.com")
    expect(travel.get('connect-src')).toBe(
      "connect-src 'self' https://api.mapbox.com https://*.tiles.mapbox.com https://events.mapbox.com",
    )
  })
})
