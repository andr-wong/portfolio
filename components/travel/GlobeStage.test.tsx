// @vitest-environment jsdom
import { afterEach, describe, expect, it } from 'vitest'
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { renderToStaticMarkup } from 'react-dom/server'
import { allCountries } from '@/lib/travel/atlas'
import { getTravelData } from '@/lib/travel/load'
import AlbumList from './AlbumList'
import GlobeStage from './GlobeStage'
import { globeView } from './globeView'
import { createFakePort, type FakePort } from './map/fakePort'
import type { MapSupportEnv } from './map/support'
import { ZOOM } from '@/lib/travel/timeline'

const data = getTravelData()
const ON: MapSupportEnv = { token: 'pk.x', reducedMotion: false, webgl: true }
const OFF: MapSupportEnv = { ...ON, token: undefined }

afterEach(cleanup)

function mount(env: MapSupportEnv, fake: FakePort = createFakePort()) {
  const view = render(
    <GlobeStage data={data} createPort={async () => fake} readEnv={() => env}>
      <h1>Travel</h1>
      <AlbumList data={data} />
    </GlobeStage>,
  )
  const link = (slug: string) => view.container.querySelector<HTMLElement>(`[data-album="${slug}"]`)!
  return { fake, view, link }
}

const views = (fake: FakePort) => fake.calls.filter((c) => (c as unknown[])[0] === 'setView') as [string, { countries: string[] }][]

describe('GlobeStage', () => {
  it('renders nothing extra when the map is off, and the album links are still there', async () => {
    const { view } = mount(OFF)
    await waitFor(() => expect(view.container.querySelector('[data-map="off"]')).not.toBeNull())
    expect(view.container.querySelectorAll('a[data-album]')).toHaveLength(data.albums.length)
    expect(view.container.querySelector('[aria-live]')).toBeNull()
    expect(view.container.querySelector('.tv-globe-map')?.childElementCount).toBe(0)
  })

  it('spins and shows every country once on', async () => {
    const { fake, view } = mount(ON)
    await waitFor(() => expect(view.container.querySelector('[data-map="on"]')).not.toBeNull())
    await waitFor(() => expect(fake.calls).toContainEqual(['setSpin', true]))
    expect(fake.calls).toContainEqual(['setView', globeView(data, null)])
    const camera = fake.calls.find((c) => (c as unknown[])[0] === 'setCamera') as [string, { zoom: number; pitch: number; bearing: number }]
    expect(camera[1]).toMatchObject({ zoom: ZOOM.globe, pitch: 0, bearing: 0 })
    expect(views(fake)[0][1].countries).toEqual(allCountries(data))
  })

  it('keeps the live map out of assistive tech and the tab order', async () => {
    const { view } = mount(ON)
    await waitFor(() => expect(view.container.querySelector('[data-map="on"]')).not.toBeNull())
    const map = view.container.querySelector('.tv-globe-map')!
    expect(map.getAttribute('aria-hidden')).toBe('true')
    expect(map.hasAttribute('tabindex')).toBe(false)
  })

  it('focusing an album link highlights it; blurring clears it', async () => {
    const { fake, view, link } = mount(ON)
    await waitFor(() => expect(view.container.querySelector('[data-map="on"]')).not.toBeNull())
    const asia = data.albums.find((a) => a.slug === 'sample-asia-2026')!
    fireEvent.focus(link(asia.slug))
    await waitFor(() => expect(fake.calls).toContainEqual(['setView', globeView(data, asia.slug)]))
    fireEvent.blur(link(asia.slug))
    await waitFor(() => expect(fake.calls.at(-1)).toEqual(['setView', globeView(data, null)]))
  })

  it('hovering an album link highlights it; leaving clears it', async () => {
    const { fake, view, link } = mount(ON)
    await waitFor(() => expect(view.container.querySelector('[data-map="on"]')).not.toBeNull())
    const slug = 'sample-europe-2024'
    fireEvent.mouseOver(link(slug))
    await waitFor(() => expect(fake.calls).toContainEqual(['setView', globeView(data, slug)]))
    fireEvent.mouseOut(link(slug))
    await waitFor(() => expect(fake.calls.at(-1)).toEqual(['setView', globeView(data, null)]))
  })

  it('clicking a country offers its albums as links, announced politely, and can be dismissed', async () => {
    const { fake, view } = mount(ON)
    await waitFor(() => expect(view.container.querySelector('[data-map="on"]')).not.toBeNull())
    const region = view.container.querySelector('[aria-live="polite"]')!
    expect(region.querySelector('a')).toBeNull()
    act(() => fake.clickCountry('JP'))
    const links = region.querySelectorAll('a')
    expect([...links].map((a) => a.getAttribute('href'))).toEqual(['/travel/sample-asia-2026'])
    expect(links[0].textContent).toBe('Play Sample · Asia 2026')
    fireEvent.click(screen.getByRole('button', { name: /close/i }))
    expect(region.querySelector('a')).toBeNull()
  })

  it('a country with no albums offers nothing', async () => {
    const { fake, view } = mount(ON)
    await waitFor(() => expect(view.container.querySelector('[data-map="on"]')).not.toBeNull())
    act(() => fake.clickCountry('ZZ'))
    expect(view.container.querySelector('[aria-live="polite"] a')).toBeNull()
  })

  it('goes back to the plain document when the port fails', async () => {
    const { fake, view } = mount(ON)
    await waitFor(() => expect(view.container.querySelector('[data-map="on"]')).not.toBeNull())
    act(() => fake.fail('context lost'))
    await waitFor(() => expect(view.container.querySelector('[data-map="off"]')).not.toBeNull())
    expect(view.container.querySelector('[aria-live]')).toBeNull()
  })
})

describe('album links as play controls', () => {
  it('each label starts with the visible word Play', () => {
    const html = renderToStaticMarkup(<AlbumList data={data} />)
    document.body.innerHTML = html
    const first = document.querySelector('a[data-album]')!
    expect(first.textContent).toMatch(/^PlaySample · Asia 2026/)
    expect(first.querySelector('.tv-play')?.textContent).toBe('Play')
  })
})
