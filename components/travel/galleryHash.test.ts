import { describe, expect, it } from 'vitest'
import { galleryHash, parseGalleryHash } from './galleryHash'

const IDS = ['sample-asia-2026-1', 'sample-asia-2026-2']

describe('galleryHash', () => {
  it('reads a known stop', () => {
    expect(parseGalleryHash('#all-sample-asia-2026-2', IDS)).toBe('sample-asia-2026-2')
  })

  it('ignores an unknown stop, an empty hash and a stop-section hash', () => {
    for (const h of ['#all-nope', '', '#stop-sample-asia-2026-2']) expect(parseGalleryHash(h, IDS)).toBeNull()
  })

  it('round-trips through galleryHash', () => {
    expect(galleryHash('sample-asia-2026-1')).toBe('#all-sample-asia-2026-1')
    expect(parseGalleryHash(galleryHash(IDS[0]), IDS)).toBe(IDS[0])
  })
})
