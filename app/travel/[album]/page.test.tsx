// @vitest-environment jsdom
import { describe, expect, it } from 'vitest'
import AlbumPage, { generateMetadata, generateStaticParams } from './page'
import { getAlbumSlugs } from '@/lib/travel/load'

describe('travel album page', () => {
  it('generateStaticParams lists every album slug', async () => {
    expect(await generateStaticParams()).toEqual(getAlbumSlugs().map((album) => ({ album })))
  })

  it('an unknown album calls notFound', async () => {
    await expect(AlbumPage({ params: Promise.resolve({ album: 'nope' }) })).rejects.toThrow()
  })

  it('renders a known album', async () => {
    const el = await AlbumPage({ params: Promise.resolve({ album: 'sample-asia-2026' }) })
    expect(el).toBeTruthy()
  })

  it('sets a per-album title and its own canonical', async () => {
    const meta = await generateMetadata({ params: Promise.resolve({ album: 'sample-europe-2024' }) })
    expect(meta.title).toBe('Sample · Europe 2024 · Travel')
    expect(meta.alternates?.canonical).toBe('/travel/sample-europe-2024')
  })

  it('returns empty metadata for an unknown album', async () => {
    expect(await generateMetadata({ params: Promise.resolve({ album: 'nope' }) })).toEqual({})
  })
})
