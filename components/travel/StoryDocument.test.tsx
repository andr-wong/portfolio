// @vitest-environment jsdom
import { beforeEach, describe, expect, it } from 'vitest'
import { renderToStaticMarkup } from 'react-dom/server'
import { screen } from '@testing-library/react'
import { MAX_HEROES_PER_STOP } from '@/lib/travel/atlas'
import { getAlbum, getTravelData } from '@/lib/travel/load'
import type { Album, TravelData } from '@/lib/travel/types'
import StoryDocument from './StoryDocument'

function mount(album: Album, data: TravelData) {
  document.body.innerHTML = renderToStaticMarkup(<StoryDocument album={album} data={data} />)
}

const data = getTravelData()
const asia = getAlbum('sample-asia-2026')!

describe('StoryDocument', () => {
  beforeEach(() => mount(asia, data))

  it('renders one section per stop in date order, each with an id', () => {
    const sections = [...document.querySelectorAll('section')]
    expect(sections.map((s) => s.id)).toEqual(asia.stopIds.map((id) => `stop-${id}`))
    const headings = sections.map((s) => s.querySelector('h2')?.textContent)
    expect(headings[0]).toBe('Tokyo · March 2026')
    expect(headings[4]).toBe('Bangkok · April 2026')
  })

  it('gives every image a non-empty alt', () => {
    const images = screen.getAllByRole('img')
    expect(images.length).toBeGreaterThan(0)
    for (const img of images) expect(img).toHaveAccessibleName()
  })

  it('shows only hero photos in the story, at most 5 per stop', () => {
    for (const section of document.querySelectorAll('section')) {
      expect(section.querySelectorAll('img').length).toBeLessThanOrEqual(MAX_HEROES_PER_STOP)
    }
    const heroCount = data.photos.filter((p) => p.albumSlug === asia.slug && p.hero).length
    expect(document.querySelectorAll('img').length).toBeLessThanOrEqual(heroCount)
    expect(document.querySelectorAll('img').length).toBeGreaterThan(0)
  })

  it('sets srcset, sizes and dimensions on each image', () => {
    const img = document.querySelector('img')!
    expect(img.getAttribute('srcset')).toMatch(/ \d+w/)
    expect(img.getAttribute('sizes')).toBeTruthy()
    expect(img.getAttribute('width')).toBeTruthy()
    expect(img.getAttribute('height')).toBeTruthy()
  })

  it('every photo of the album is reachable: sum of "See all" counts equals the album’s photo count', () => {
    const buttons = [...document.querySelectorAll<HTMLButtonElement>('button[data-gallery]')]
    expect(buttons.map((b) => b.dataset.gallery)).toEqual(asia.stopIds)
    const total = buttons.reduce((sum, b) => sum + Number(/See all (\d+) from/.exec(b.textContent ?? '')![1]), 0)
    expect(total).toBe(data.photos.filter((p) => p.albumSlug === asia.slug).length)
    expect(buttons.every((b) => b.type === 'button')).toBe(true)
  })

  it('a stop with no heroes still has its section and its "See all" button', () => {
    const stop = data.stops.find((s) => s.id === asia.stopIds[0])!
    const noHeroes: TravelData = {
      ...data,
      photos: data.photos.map((p) => (p.stopId === stop.id ? { ...p, hero: false } : p)),
    }
    mount(asia, noHeroes)
    const section = document.getElementById(`stop-${stop.id}`)!
    expect(section).toBeTruthy()
    expect(section.querySelectorAll('img')).toHaveLength(0)
    expect(section.querySelector('button')?.textContent).toBe(`See all ${stop.photoIds.length} from ${stop.name}`)
  })

  it('draws the route still as a decorative svg, and omits it for an album with no route', () => {
    expect(document.querySelector('svg[aria-hidden="true"]')).toBeTruthy()
    mount(getAlbum('sample-adelaide')!, data)
    expect(document.querySelector('svg')).toBeNull()
  })
})
