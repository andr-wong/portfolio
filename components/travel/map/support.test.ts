import { describe, expect, it } from 'vitest'
import { decideMapSupport, mapOffReason } from './support'

describe('decideMapSupport', () => {
  it.each([
    [{ token: 'pk.x', reducedMotion: false, webgl: true }, 'on'],
    [{ token: undefined, reducedMotion: false, webgl: true }, 'off'],
    [{ token: '', reducedMotion: false, webgl: true }, 'off'],
    [{ token: 'pk.x', reducedMotion: true, webgl: true }, 'off'],
    [{ token: 'pk.x', reducedMotion: false, webgl: false }, 'off'],
  ] as const)('decideMapSupport(%o) is %s', (env, want) => {
    expect(decideMapSupport(env)).toBe(want)
  })
})

describe('mapOffReason', () => {
  it.each([
    [{ token: 'pk.x', reducedMotion: false, webgl: true }, null],
    [{ token: undefined, reducedMotion: false, webgl: true }, 'no token (NEXT_PUBLIC_MAPBOX_TOKEN is not set)'],
    [{ token: '', reducedMotion: false, webgl: true }, 'no token (NEXT_PUBLIC_MAPBOX_TOKEN is not set)'],
    [{ token: 'pk.x', reducedMotion: true, webgl: true }, 'reduced motion is on'],
    [{ token: 'pk.x', reducedMotion: false, webgl: false }, 'no WebGL'],
  ] as const)('mapOffReason(%o) is %s', (env, want) => {
    expect(mapOffReason(env)).toBe(want)
  })
})
