// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi, type MockInstance } from 'vitest'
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

// The map logs why it is off; these tests assert on it rather than print it.
let warn: MockInstance<typeof console.warn>
beforeEach(() => {
  warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
})
afterEach(() => {
  cleanup()
  warn.mockRestore()
})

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
    expect(view.container.querySelector('.tv-globe-map .tv-map-inner')?.childElementCount).toBe(0)
    expect(warn).toHaveBeenCalledWith('[travel] map off: no token (NEXT_PUBLIC_MAPBOX_TOKEN is not set)')
  })

  it('starts the map at the whole-globe view over home, not at a default', async () => {
    let first: unknown
    const fake = createFakePort()
    render(
      <GlobeStage data={data} createPort={async (_el, _token, _signal, camera) => ((first = camera), fake)} readEnv={() => ON}>
        <h1>Travel</h1>
      </GlobeStage>,
    )
    await waitFor(() => expect(first).toBeDefined())
    expect(first).toEqual({ center: data.home.coord, zoom: ZOOM.globe, pitch: 0, bearing: 0 })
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

  it('leaves the map container visible to assistive tech, so its attribution stays usable, and out of the tab order', async () => {
    // The adapter hides only the canvas; the fake port has none, so check the containers themselves.
    const { view } = mount(ON)
    await waitFor(() => expect(view.container.querySelector('[data-map="on"]')).not.toBeNull())
    const map = view.container.querySelector('.tv-globe-map')!
    for (const el of [map, map.querySelector('.tv-map-inner')!]) {
      expect(el.closest('[aria-hidden="true"], [inert]')).toBeNull()
      expect(el.hasAttribute('tabindex')).toBe(false)
    }
  })

  it('marks the map wrapper as not on while pending or off, which the CSS keys its click-through on', async () => {
    // jsdom cannot test stacking or hit-testing; this guards the hook `.tv-globe:not([data-map='on']) .tv-globe-map` relies on.
    const pending = mount(ON)
    expect(pending.view.container.querySelector('.tv-globe[data-map="pending"] > .tv-globe-map')).not.toBeNull()
    cleanup()
    const off = mount(OFF)
    await waitFor(() => expect(off.view.container.querySelector('.tv-globe[data-map="off"] > .tv-globe-map')).not.toBeNull())
  })

  it('hands the map adapter a plain inner element, not the one it positions', async () => {
    let given: HTMLElement | null = null
    const fake = createFakePort()
    const view = render(
      <GlobeStage data={data} createPort={async (el) => ((given = el), fake)} readEnv={() => ON}>
        <h1>Travel</h1>
      </GlobeStage>,
    )
    await waitFor(() => expect(given).not.toBeNull())
    expect(given!.parentElement).toBe(view.container.querySelector('.tv-globe-map'))
    expect(given!.className).toBe('tv-map-inner')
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

  it('keeps one live region in the DOM before and after a country is clicked', async () => {
    const { fake, view } = mount(ON)
    await waitFor(() => expect(view.container.querySelector('[data-map="on"]')).not.toBeNull())
    const before = view.container.querySelector('[aria-live="polite"]')!
    act(() => fake.clickCountry('JP'))
    const after = view.container.querySelector('[aria-live="polite"]')!
    expect(after).toBe(before)
    expect(after.querySelector('a')).not.toBeNull()
  })

  it('after Close, focus moves to the first album link, not body', async () => {
    const { fake, view, link } = mount(ON)
    await waitFor(() => expect(view.container.querySelector('[data-map="on"]')).not.toBeNull())
    act(() => fake.clickCountry('JP'))
    const close = screen.getByRole('button', { name: /close/i })
    close.focus()
    fireEvent.click(close)
    expect(document.activeElement).toBe(link(data.albums[0].slug))
    expect(document.activeElement).not.toBe(document.body)
  })

  it('Escape inside the panel dismisses it and restores focus', async () => {
    const { fake, view, link } = mount(ON)
    await waitFor(() => expect(view.container.querySelector('[data-map="on"]')).not.toBeNull())
    act(() => fake.clickCountry('JP'))
    const panelLink = view.container.querySelector<HTMLElement>('[aria-live] a')!
    panelLink.focus()
    fireEvent.keyDown(panelLink, { key: 'Escape' })
    expect(view.container.querySelector('[aria-live] a')).toBeNull()
    expect(document.activeElement).toBe(link(data.albums[0].slug))
  })

  it('moving between children of one album link does not clear the highlight', async () => {
    const { fake, view, link } = mount(ON)
    await waitFor(() => expect(view.container.querySelector('[data-map="on"]')).not.toBeNull())
    const slug = 'sample-europe-2024'
    const a = link(slug)
    fireEvent.mouseOver(a)
    await waitFor(() => expect(fake.calls).toContainEqual(['setView', globeView(data, slug)]))
    const count = fake.calls.length
    fireEvent.mouseOut(a.querySelector('.tv-play')!, { relatedTarget: a.querySelector('.tv-album-title') })
    expect(fake.calls.length).toBe(count)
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
    expect(warn).toHaveBeenCalledWith('[travel] map off: context lost')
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
