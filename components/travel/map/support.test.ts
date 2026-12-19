import { describe, expect, it } from 'vitest'
import { decideMapSupport } from './support'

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
