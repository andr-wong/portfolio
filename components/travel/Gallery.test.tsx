// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { getAlbum, getTravelData } from '@/lib/travel/load'
import Gallery from './Gallery'
import StoryDocument from './StoryDocument'

const data = getTravelData()
const asia = getAlbum('sample-asia-2026')!
const KYOTO = 'sample-asia-2026-2' // 3 photos

function mount() {
  return render(
    <>
      <StoryDocument album={asia} data={data} />
      <Gallery album={asia} data={data} />
    </>,
  )
}

function seeAll(stopId: string): HTMLElement {
  return document.querySelector<HTMLElement>(`[data-gallery="${stopId}"]`)!
}

function openKyoto(): HTMLElement {
  const button = seeAll(KYOTO)
  button.focus()
  fireEvent.click(button)
  return button
}

function key(k: string) {
  fireEvent.keyDown(document.activeElement ?? document.body, { key: k })
}

beforeEach(() => {
  window.history.replaceState(null, '', '/travel/sample-asia-2026')
})
afterEach(() => {
  cleanup()
  window.history.replaceState(null, '', '/')
})

describe('Gallery', () => {
  it('renders nothing until opened', () => {
    mount()
    expect(screen.queryByRole('dialog')).toBeNull()
  })

  it('opens on the "See all" button and shows every photo of that stop', () => {
    mount()
    openKyoto()
    const dialog = screen.getByRole('dialog')
    expect(within(dialog).getAllByRole('img')).toHaveLength(3)
    expect(within(dialog).getAllByRole('button', { name: /photo \d+ of 3/i })).toHaveLength(3)
  })

  it('loads grid images lazily', () => {
    mount()
    openKyoto()
    for (const img of within(screen.getByRole('dialog')).getAllByRole('img')) {
      expect(img).toHaveAttribute('loading', 'lazy')
    }
  })

  it('is a modal dialog whose accessible name contains the stop name', () => {
    mount()
    openKyoto()
    const dialog = screen.getByRole('dialog', { name: /Kyoto/ })
    expect(dialog).toHaveAttribute('aria-modal', 'true')
  })

  it('Escape closes it and focus returns to the button', () => {
    mount()
    const button = openKyoto()
    key('Escape')
    expect(screen.queryByRole('dialog')).toBeNull()
    expect(document.activeElement).toBe(button)
  })

  it('restores focus only after the opener is no longer inert', () => {
    mount()
    const button = seeAll(KYOTO)
    const page = button.closest('article')!.parentElement!
    const inertWhenFocused: boolean[] = []
    const realFocus = button.focus.bind(button)
    button.focus = () => {
      inertWhenFocused.push(page.hasAttribute('inert'))
      realFocus()
    }
    realFocus()
    fireEvent.click(button)
    inertWhenFocused.length = 0
    expect(page).toHaveAttribute('inert')
    key('Escape')
    expect(inertWhenFocused).toEqual([false])
    expect(document.activeElement).toBe(button)
  })

  it('returns focus to the stop button when opened from the hash', () => {
    window.history.replaceState(null, '', `/travel/sample-asia-2026#all-${KYOTO}`)
    mount()
    key('Escape')
    expect(document.activeElement).toBe(seeAll(KYOTO))
  })

  it('keeps focus on Next and Previous while stepping through photos', () => {
    mount()
    openKyoto()
    fireEvent.click(screen.getByRole('button', { name: /photo 1 of 3/i }))
    expect(document.activeElement).toBe(screen.getByRole('button', { name: /back to all/i }))
    const next = screen.getByRole('button', { name: /next/i })
    next.focus()
    fireEvent.click(next)
    expect(screen.getByText('Photo 2 of 3')).toBeInTheDocument()
    expect(document.activeElement).toBe(next)
    const previous = screen.getByRole('button', { name: /previous/i })
    previous.focus()
    fireEvent.click(previous)
    expect(document.activeElement).toBe(previous)
  })

  it('the close button closes it and returns focus', () => {
    mount()
    const button = openKyoto()
    fireEvent.click(screen.getByRole('button', { name: /close/i }))
    expect(screen.queryByRole('dialog')).toBeNull()
    expect(document.activeElement).toBe(button)
  })

  it('shows a photo large, uncropped, and Escape goes back to the grid first', () => {
    mount()
    openKyoto()
    fireEvent.click(screen.getAllByRole('button', { name: /photo 2 of 3/i })[0])
    const dialog = screen.getByRole('dialog')
    expect(screen.getByText('Photo 2 of 3')).toBeInTheDocument()
    expect(within(dialog).getAllByRole('img')).toHaveLength(1)
    key('Escape')
    expect(screen.getByRole('dialog')).toBeInTheDocument()
    expect(within(screen.getByRole('dialog')).getAllByRole('img')).toHaveLength(3)
    expect(document.activeElement).toBe(screen.getByRole('button', { name: /photo 2 of 3/i }))
  })

  it('asks for a full-width source in the large view and a small one in the grid', () => {
    mount()
    openKyoto()
    const thumbSizes = within(screen.getByRole('dialog')).getAllByRole('img')[0].getAttribute('sizes')
    expect(thumbSizes).not.toContain('760px')
    fireEvent.click(screen.getByRole('button', { name: /photo 1 of 3/i }))
    expect(within(screen.getByRole('dialog')).getByRole('img')).toHaveAttribute('sizes', '100vw')
  })

  it('ArrowRight and ArrowLeft move between large photos and stop at the ends', () => {
    mount()
    openKyoto()
    fireEvent.click(screen.getByRole('button', { name: /photo 1 of 3/i }))
    key('ArrowLeft')
    expect(screen.getByText('Photo 1 of 3')).toBeInTheDocument()
    key('ArrowRight')
    expect(screen.getByText('Photo 2 of 3')).toBeInTheDocument()
    key('ArrowRight')
    key('ArrowRight')
    expect(screen.getByText('Photo 3 of 3')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /next/i })).toHaveAttribute('aria-disabled', 'true')
    key('ArrowLeft')
    expect(screen.getByText('Photo 2 of 3')).toBeInTheDocument()
  })

  it('previous and next buttons move too', () => {
    mount()
    openKyoto()
    fireEvent.click(screen.getByRole('button', { name: /photo 1 of 3/i }))
    fireEvent.click(screen.getByRole('button', { name: /next/i }))
    expect(screen.getByText('Photo 2 of 3')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: /previous/i }))
    expect(screen.getByText('Photo 1 of 3')).toBeInTheDocument()
  })

  it('opens from the URL hash on load', () => {
    window.history.replaceState(null, '', `/travel/sample-asia-2026#all-${KYOTO}`)
    mount()
    expect(screen.getByRole('dialog', { name: /Kyoto/ })).toBeInTheDocument()
  })

  it('closing clears the hash without adding a history entry', () => {
    window.history.replaceState(null, '', `/travel/sample-asia-2026#all-${KYOTO}`)
    const before = window.history.length
    mount()
    key('Escape')
    expect(window.location.hash).toBe('')
    expect(window.history.length).toBe(before)
  })

  it('writes the hash on open without adding a history entry', () => {
    mount()
    const before = window.history.length
    openKyoto()
    expect(window.location.hash).toBe(`#all-${KYOTO}`)
    expect(window.history.length).toBe(before)
  })

  it('does nothing for a hash naming an unknown stop', () => {
    window.history.replaceState(null, '', '/travel/sample-asia-2026#all-nope')
    mount()
    expect(screen.queryByRole('dialog')).toBeNull()
  })

  it('opens for a [data-gallery] button rendered outside the story document', () => {
    render(<Gallery album={asia} data={data} />)
    const outside = document.createElement('button')
    outside.dataset.gallery = KYOTO
    document.body.append(outside)
    fireEvent.click(outside)
    expect(screen.getByRole('dialog', { name: /Kyoto/ })).toBeInTheDocument()
    outside.remove()
  })

  it('keeps focus inside the dialog while open', () => {
    mount()
    openKyoto()
    const dialog = screen.getByRole('dialog')
    expect(dialog.contains(document.activeElement)).toBe(true)
    const focusables = dialog.querySelectorAll<HTMLElement>('button')
    const last = focusables[focusables.length - 1]
    last.focus()
    fireEvent.keyDown(last, { key: 'Tab' })
    expect(dialog.contains(document.activeElement)).toBe(true)
    expect(document.activeElement).toBe(focusables[0])
    fireEvent.keyDown(focusables[0], { key: 'Tab', shiftKey: true })
    expect(document.activeElement).toBe(last)
  })

  it('makes the rest of the page inert while open and restores it on close', () => {
    mount()
    const page = document.querySelector('article')!.parentElement!
    openKyoto()
    expect(page).toHaveAttribute('inert')
    act(() => key('Escape'))
    expect(page).not.toHaveAttribute('inert')
  })
})
