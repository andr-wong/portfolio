// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi, type MockInstance } from 'vitest'
import { act, cleanup, fireEvent, render, waitFor, within } from '@testing-library/react'
import { photoAlt } from '@/lib/travel/atlas'
import { getAlbum, getTravelData } from '@/lib/travel/load'
import { buildTimeline, OPEN_RAMP, storyStateAt, type Segment } from '@/lib/travel/timeline'
import { createFakePort, type FakePort } from './map/fakePort'
import type { MapSupportEnv } from './map/support'
import { revealStyle } from './PhotoReveal'
import StoryDocument from './StoryDocument'
import StoryStage from './StoryStage'
import { storyMapView } from './storyView'

const data = getTravelData()
const asia = getAlbum('sample-asia-2026')!
const timeline = buildTimeline(asia, data)
const ON: MapSupportEnv = { token: 'pk.x', reducedMotion: false, webgl: true }
const OFF: MapSupportEnv = { ...ON, reducedMotion: true }
const TRACK_HEIGHT = 10_000

type PhotoSegment = Extract<Segment, { kind: 'photo' }>
const photoSegments = timeline.segments.filter((s): s is PhotoSegment => s.kind === 'photo')
const travelSegment = timeline.segments.find((s) => s.kind === 'travel')!

let scrollIntoView: ReturnType<typeof vi.fn>
// The map logs why it is off; these tests assert on it rather than print it.
let warn: MockInstance<typeof console.warn>
let scrollTo: ReturnType<typeof vi.fn>

beforeEach(() => {
  scrollIntoView = vi.fn()
  scrollTo = vi.fn()
  Element.prototype.scrollIntoView = scrollIntoView as unknown as Element['scrollIntoView']
  window.scrollTo = scrollTo as unknown as typeof window.scrollTo
  warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
})
afterEach(() => {
  cleanup()
  warn.mockRestore()
})

function mount(env: MapSupportEnv, fake: FakePort = createFakePort()) {
  const view = render(
    <StoryStage album={asia} data={data} createPort={async () => fake} readEnv={() => env}>
      <StoryDocument album={asia} data={data} />
    </StoryStage>,
  )
  const wrapper = () => view.container.firstElementChild as HTMLElement
  const stage = () => view.container.querySelector<HTMLElement>('.tv-story-stage')!
  return { fake, view, wrapper, stage }
}

async function mountOn(fake: FakePort = createFakePort()) {
  const mounted = mount(ON, fake)
  await waitFor(() => expect(mounted.wrapper().getAttribute('data-map')).toBe('on'))
  return mounted
}

const cameras = (fake: FakePort) => fake.calls.filter((c) => (c as unknown[])[0] === 'setCamera').map((c) => (c as unknown[])[1])
const views = (fake: FakePort) => fake.calls.filter((c) => (c as unknown[])[0] === 'setView').map((c) => (c as unknown[])[1])

/** Places the track so the story reads `progress`, scrolls, and returns the progress the page will compute. */
async function scrollStory(container: HTMLElement, progress: number): Promise<number> {
  const track = container.querySelector<HTMLElement>('.tv-story-track')!
  const travel = TRACK_HEIGHT - window.innerHeight
  const top = -progress * travel
  track.getBoundingClientRect = () => ({ top, height: TRACK_HEIGHT }) as DOMRect
  await act(async () => {
    window.dispatchEvent(new Event('scroll'))
    await new Promise((resolve) => requestAnimationFrame(() => resolve(null)))
  })
  return -top / travel
}

const midOf = (s: Segment) => (s.start + s.end) / 2
const photoById = (id: string) => data.photos.find((p) => p.id === id)!

describe('StoryStage', () => {
  it('leaves the plain document alone when the map is off', async () => {
    const fake = createFakePort()
    const { view, wrapper } = mount(OFF, fake)
    await waitFor(() => expect(view.container.querySelector('.tv-story-track')).toBeNull())
    expect(wrapper().hasAttribute('data-map')).toBe(false)
    expect(view.container.querySelectorAll('section.tv-stop')).toHaveLength(asia.stopIds.length)
    expect(view.container.querySelector('[aria-hidden="true"] img')).toBeNull()
    expect(fake.calls).toEqual([])
    expect(warn).toHaveBeenCalledWith('[travel] map off: reduced motion is on')
  })

  it('shows the plain document while the map is pending', () => {
    const { view, wrapper } = mount(ON, createFakePort())
    expect(wrapper().hasAttribute('data-map')).toBe(false)
    expect(view.container.querySelector('.tv-reveal')).toBeNull()
  })

  it('sets data-map="on" and sends a camera and a view once on', async () => {
    const { fake } = await mountOn()
    const start = storyStateAt(timeline, 0)
    await waitFor(() => expect(cameras(fake)).toContainEqual(start.camera))
    expect(views(fake)).toContainEqual(storyMapView(asia, data, start))
  })

  it('sends a new camera when progress changes', async () => {
    const { fake, view } = await mountOn()
    const p = await scrollStory(view.container, midOf(travelSegment))
    const state = storyStateAt(timeline, p)
    expect(cameras(fake).at(-1)).toEqual(state.camera)
    expect(views(fake).at(-1)).toEqual(storyMapView(asia, data, state))
    expect(state.camera).not.toEqual(timeline.globe)
  })

  it('shows the photo for the current state with its alt text', async () => {
    const { view, stage } = await mountOn()
    const seg = photoSegments[1]
    const p = await scrollStory(view.container, midOf(seg))
    const state = storyStateAt(timeline, p)
    expect(state.photoId).toBe(seg.photoId)
    const img = within(stage()).getByAltText(photoAlt(photoById(seg.photoId)))
    expect(img.getAttribute('sizes')).toBe('100vw')
    expect(stage().hasAttribute('data-corner')).toBe(state.mapMode === 'corner')
  })

  it('offers that stop’s gallery from the open photo, outside the tab order', async () => {
    const { view, stage } = await mountOn()
    const seg = photoSegments[0]
    await scrollStory(view.container, midOf(seg))
    const button = stage().querySelector<HTMLButtonElement>(`.tv-reveal [data-gallery="${seg.stopId}"]`)!
    expect(button.type).toBe('button')
    expect(button.tabIndex).toBe(-1)
    expect(button.closest('[aria-hidden="true"]')).not.toBeNull()
  })

  it('hides the stage’s duplicate photo and dimming from assistive tech, but not the map and its attribution', async () => {
    const { view, stage } = await mountOn()
    await scrollStory(view.container, midOf(photoSegments[0]))
    expect(stage().querySelector('.tv-reveal')!.getAttribute('aria-hidden')).toBe('true')
    expect(stage().querySelector('.tv-story-scrim')!.getAttribute('aria-hidden')).toBe('true')
    const map = stage().querySelector<HTMLElement>('.tv-story-map')!
    for (const el of [map, ...map.querySelectorAll('*')]) {
      expect(el.closest('[aria-hidden="true"], [inert]')).toBeNull()
      expect(el.hasAttribute('tabindex')).toBe(false)
    }
  })

  it('hands the map adapter a plain inner element, not the one it positions', async () => {
    let given: HTMLElement | null = null
    const fake = createFakePort()
    const view = render(
      <StoryStage album={asia} data={data} createPort={async (el) => ((given = el), fake)} readEnv={() => ON}>
        <StoryDocument album={asia} data={data} />
      </StoryStage>,
    )
    await waitFor(() => expect(given).not.toBeNull())
    const outer = view.container.querySelector('.tv-story-map')!
    expect(given!.parentElement).toBe(outer)
    expect(given!.className).toBe('tv-map-inner')
  })

  it('grows the photo from its stop’s dot and fills the screen when open', async () => {
    // Projects 1° to 1000 px, so a photo taken 0.002° from its stop's centre lands 2 px away from the dot.
    const fake = createFakePort()
    const { view } = await mountOn({ ...fake, project: ([lng, lat]) => ({ x: lng * 1000, y: lat * 1000 }) })
    const seg = photoSegments[0]
    const p = await scrollStory(view.container, seg.start + (seg.end - seg.start) * OPEN_RAMP * 0.01)
    const lens = view.container.querySelector<HTMLElement>('.tv-reveal-lens')!
    const [lng, lat] = data.stops.find((s) => s.id === seg.stopId)!.center
    const viewport = { width: window.innerWidth, height: window.innerHeight }
    const open = storyStateAt(timeline, p).open
    expect(lens.style.transform).toBe(revealStyle({ x: lng * 1000, y: lat * 1000 }, viewport, open).transform)
    const [photoLng, photoLat] = photoById(seg.photoId).coord
    expect(lens.style.transform).not.toBe(revealStyle({ x: photoLng * 1000, y: photoLat * 1000 }, viewport, open).transform)
    expect(Number(lens.style.transform.match(/scale\(([\d.]+)\)/)![1])).toBeLessThan(0.05)

    await scrollStory(view.container, midOf(seg))
    expect(lens.style.transform).toBe('translate(0px, 0px) scale(1)')
  })

  it('takes the photo away between stops', async () => {
    const { view } = await mountOn()
    await scrollStory(view.container, midOf(photoSegments[0]))
    expect(view.container.querySelector('.tv-reveal')).not.toBeNull()
    await scrollStory(view.container, midOf(travelSegment))
    expect(view.container.querySelector('.tv-reveal')).toBeNull()
  })

  it('keeps every stop section in the document while the map is on', async () => {
    const { view } = await mountOn()
    const sections = [...view.container.querySelectorAll('section.tv-stop')]
    expect(sections.map((s) => s.id)).toEqual(asia.stopIds.map((id) => `stop-${id}`))
    for (const section of sections) {
      expect(section.closest('[aria-hidden="true"]')).toBeNull()
      expect(section.closest('[hidden]')).toBeNull()
    }
  })

  it('scrolls the story to a stop when its See all button takes keyboard focus', async () => {
    const { view } = await mountOn()
    const seg = photoSegments.find((s) => s.first && s.stopId === asia.stopIds[2])!
    await scrollStory(view.container, 0)
    const button = view.container.querySelector<HTMLElement>(`#stop-${seg.stopId} [data-gallery]`)!
    fireEvent.focus(button)
    expect(scrollTo).toHaveBeenCalledTimes(1)
    const { top } = scrollTo.mock.calls[0][0] as { top: number }
    const progress = top / (TRACK_HEIGHT - window.innerHeight)
    const state = storyStateAt(timeline, progress)
    expect(state).toMatchObject({ stopId: seg.stopId, photoId: seg.photoId, open: 1 })
  })

  it('scrolls to where the route passes a stop with no hero photo when focus lands there', async () => {
    const { view } = await mountOn()
    const quiet = asia.stopIds.find((id) => !photoSegments.some((s) => s.stopId === id))!
    const nextStaged = asia.stopIds.slice(asia.stopIds.indexOf(quiet) + 1).find((id) => photoSegments.some((s) => s.stopId === id))!
    await scrollStory(view.container, 0)
    fireEvent.focus(view.container.querySelector<HTMLElement>(`#stop-${quiet} [data-gallery]`)!)
    expect(scrollTo).toHaveBeenCalledTimes(1)
    const { top } = scrollTo.mock.calls[0][0] as { top: number }
    const state = storyStateAt(timeline, top / (TRACK_HEIGHT - window.innerHeight))
    expect(state).toMatchObject({ kind: 'travel', stopId: nextStaged })
  })

  it('scrolls to a stop for any focusable element inside its hidden section, not only See all', async () => {
    const { view } = await mountOn()
    const seg = photoSegments.find((s) => s.first && s.stopId === asia.stopIds[1])!
    await scrollStory(view.container, 0)
    const heading = view.container.querySelector<HTMLElement>(`#stop-${seg.stopId} h2`)!
    heading.tabIndex = 0
    fireEvent.focus(heading)
    const { top } = scrollTo.mock.calls[0][0] as { top: number }
    expect(storyStateAt(timeline, top / (TRACK_HEIGHT - window.innerHeight))).toMatchObject({ photoId: seg.photoId, open: 1 })
  })

  it('does not move the story when focus returns to the stop already on screen', async () => {
    const { view } = await mountOn()
    const seg = photoSegments.find((s) => s.first && s.stopId === asia.stopIds[0])!
    await scrollStory(view.container, midOf(seg))
    fireEvent.focus(view.container.querySelector<HTMLElement>(`#stop-${seg.stopId} [data-gallery]`)!)
    expect(scrollTo).not.toHaveBeenCalled()
  })

  it('fetches the photo on screen and the next one, and no further', async () => {
    // Uses the last photos, which no earlier test in this file reaches: preload links outlive a test.
    const [current, next, after] = photoSegments.slice(-3)
    const { view } = await mountOn()
    await scrollStory(view.container, midOf(current))
    const preloaded = () =>
      [...document.head.querySelectorAll<HTMLLinkElement>('link[rel="preload"][as="image"]')].map((l) => l.getAttribute('imagesrcset'))
    const srcset = (id: string) => photoById(id).sources.map((s) => `${s.url} ${s.width}w`).join(', ')
    expect(preloaded()).toContain(srcset(next.photoId))
    expect(preloaded()).not.toContain(srcset(after.photoId))
    const link = [...document.head.querySelectorAll<HTMLLinkElement>('link[rel="preload"]')].find(
      (l) => l.getAttribute('imagesrcset') === srcset(next.photoId),
    )!
    expect(link.getAttribute('imagesizes')).toBe('100vw')
  })

  it('keeps the stop sections and the stage as siblings in one wrapper, which the CSS stacks', async () => {
    // jsdom cannot test stacking; this guards the structure the z-index rules rely on:
    // the stage and the focused stop share .tv-storystage's stacking context, and the stop is not inside the stage.
    const { view, wrapper, stage } = await mountOn()
    expect(wrapper().classList.contains('tv-storystage')).toBe(true)
    expect(stage().closest('.tv-storystage')).toBe(wrapper())
    for (const button of view.container.querySelectorAll<HTMLElement>('section.tv-stop [data-gallery]')) {
      expect(button.closest('.tv-storystage')).toBe(wrapper())
      expect(stage().contains(button)).toBe(false)
    }
  })

  it('returns to the plain document when the port reports a failure', async () => {
    const { fake, view, wrapper } = await mountOn()
    const seg = photoSegments.find((s) => s.stopId === asia.stopIds[1])!
    await scrollStory(view.container, midOf(seg))
    act(() => fake.fail('context lost'))
    await waitFor(() => expect(wrapper().hasAttribute('data-map')).toBe(false))
    expect(warn).toHaveBeenCalledWith('[travel] map off: context lost')
    expect(view.container.querySelector('.tv-story-track')).toBeNull()
    const images = view.container.querySelectorAll('section.tv-stop img')
    expect(images.length).toBeGreaterThan(0)
    for (const img of images) {
      expect(img.closest('[aria-hidden="true"]')).toBeNull()
      expect(img.closest('[hidden]')).toBeNull()
    }
    expect(scrollIntoView).toHaveBeenCalled()
    expect(scrollIntoView.mock.contexts.at(-1)).toBe(view.container.querySelector(`#stop-${seg.stopId}`))
  })
})
