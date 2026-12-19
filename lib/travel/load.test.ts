import { describe, expect, it } from 'vitest'
import { getAlbum, getAlbumSlugs, getTravelData } from './load'

describe('travel loader', () => {
  it('lists album slugs in album order', () => {
    expect(getAlbumSlugs()).toEqual(['sample-asia-2026', 'sample-europe-2024', 'sample-adelaide'])
  })

  it('finds an album by slug', () => {
    expect(getAlbum('sample-adelaide')?.slug).toBe('sample-adelaide')
  })

  it('returns undefined for an unknown album', () => {
    expect(getAlbum('nope')).toBeUndefined()
  })

  it('parses once and returns the same object', () => {
    expect(getTravelData()).toBe(getTravelData())
  })
})
