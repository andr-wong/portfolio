// @vitest-environment jsdom
import { renderToStaticMarkup } from 'react-dom/server'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import TillPage from '../TillPage'
import { startEngine } from './index'
import { minutesToReset } from './hero'
import { reply } from './terminal'

vi.mock('next/font/google', () => ({ Bricolage_Grotesque: () => ({ variable: 'd' }), JetBrains_Mono: () => ({ variable: 'm' }) }))

describe('minutesToReset', () => {
  it('counts down to Monday midnight in Adelaide, not UTC', () => {
    // Sunday 23:30 in Adelaide (UTC+10:30 in December)
    expect(minutesToReset(new Date('2026-12-13T13:00:00Z'))).toBe(30)
  })
  it('rolls over to a full week right after the reset', () => {
    expect(minutesToReset(new Date('2026-12-13T13:30:00Z'))).toBe(7 * 1440)
  })
})

describe('terminal replies', () => {
  it('answers known commands and rejects unknown or inherited ones', () => {
    expect(reply('whoami')).toContain('Andrew Wong')
    expect(reply('sudo rm')).toContain('Nice try')
    expect(reply('nope')).toBeNull()
    expect(reply('constructor')).toBeNull()
  })
  it('never prints the email address', () => {
    for (const c of ['help', 'whoami', 'contact']) expect(reply(c)).not.toContain('@')
  })
})

describe('startEngine', () => {
  let root: HTMLElement
  beforeEach(() => {
    vi.stubGlobal('matchMedia', () => Object.assign(new EventTarget(), { matches: false }))
    vi.stubGlobal('IntersectionObserver', class { observe() {} disconnect() {} })
    Object.defineProperty(document, 'fonts', { configurable: true, value: { ready: Promise.resolve() } })
    HTMLCanvasElement.prototype.getContext = (() => null) as never
    document.body.innerHTML = renderToStaticMarkup(<TillPage />)
    root = document.querySelector<HTMLElement>('.v7')!
  })
  afterEach(() => { vi.unstubAllGlobals(); vi.restoreAllMocks(); document.body.innerHTML = '' })

  it('starts every scene without an error, and twice gives no duplicates', () => {
    const errors = vi.spyOn(console, 'error').mockImplementation(() => {})
    startEngine(root)()
    const once = root.querySelectorAll('*').length
    startEngine(root)()
    expect(errors).not.toHaveBeenCalled()
    expect(root.querySelectorAll('*').length).toBe(once)
    expect(root.querySelectorAll('#days i')).toHaveLength(53)
  })

  it('opens the terminal with Cmd+K and stops listening once disposed', () => {
    const stop = startEngine(root), term = root.querySelector('#term')!
    const cmdK = () => window.dispatchEvent(new KeyboardEvent('keydown', { key: 'k', metaKey: true }))
    cmdK()
    expect(term.classList.contains('open')).toBe(true)
    stop()
    cmdK()
    expect(term.classList.contains('open')).toBe(true)
  })

  it('opens the phone menu, blocks the page behind it, and closes on a link', () => {
    const stop = startEngine(root), button = root.querySelector<HTMLElement>('#menuBtn')!, main = root.querySelector('main')!
    button.click()
    expect(root.dataset.menu).toBe('open')
    expect(button.getAttribute('aria-expanded')).toBe('true')
    expect(main.inert).toBe(true)
    root.querySelector<HTMLElement>('#menu a[href="#projects"]')!.click()
    expect(root.dataset.menu).toBe('closed')
    expect(main.inert).toBe(false)
    button.click()
    stop()
    expect(document.documentElement.style.overflow).toBe('')
  })

  it('pauses looping animations in sections that are off screen', () => {
    const seen: [Element, (e: { isIntersecting: boolean }[]) => void][] = []
    vi.stubGlobal('IntersectionObserver', class { constructor(private cb: (e: { isIntersecting: boolean }[]) => void) {} observe(el: Element) { seen.push([el, this.cb]) } disconnect() {} })
    const stop = startEngine(root)
    const [el, cb] = seen.find(([e]) => e.id === 'profile')!
    cb([{ isIntersecting: false }])
    expect(el.hasAttribute('data-off')).toBe(true)
    cb([{ isIntersecting: true }])
    expect(el.hasAttribute('data-off')).toBe(false)
    stop()
  })

  it('has no dead links', () => {
    const hrefs = [...root.querySelectorAll('a')].map((a) => a.getAttribute('href')!)
    for (const href of hrefs) {
      expect(href).not.toBe('#')
      if (href.startsWith('#')) expect(root.querySelector(href), href).not.toBeNull()
    }
  })
})
