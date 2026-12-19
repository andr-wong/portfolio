// @vitest-environment jsdom
import { renderToStaticMarkup } from 'react-dom/server'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import TillPage from '../TillPage'
import { SCENES, startEngine } from './index'
import { startPiano } from './projects'
import { skyFor } from './profile'
import { reply } from './terminal'

vi.mock('next/font/google', () => ({ Bricolage_Grotesque: () => ({ variable: 'd' }), JetBrains_Mono: () => ({ variable: 'm' }) }))

describe('skyFor', () => {
  it('picks the sky from the Adelaide hour', () => {
    expect([6, 12, 17, 18, 19, 20, 5].map(skyFor)).toEqual(['day', 'day', 'day', 'dusk', 'dusk', 'night', 'night'])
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
  afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); vi.restoreAllMocks(); document.body.innerHTML = '' })

  it('starts every scene without an error, and twice gives no duplicates', () => {
    const errors = vi.spyOn(console, 'error').mockImplementation(() => {})
    startEngine(root)()
    const once = root.querySelectorAll('*').length
    startEngine(root)()
    expect(errors).not.toHaveBeenCalled()
    expect(root.querySelectorAll('*').length).toBe(once)
    expect(root.querySelector('#clock')!.textContent).toMatch(/^\d\d:\d\d$/)
    expect(SCENES).toContain(startPiano)
  })

  it('shows Adelaide time on the profile card', () => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date('2026-12-19T03:05:00Z')) // 13:35 ACDT
    const stop = startEngine(root)
    expect(root.querySelector('#clock')!.textContent).toBe('13:35')
    expect(root.querySelector('#tz')!.textContent).toBe('ACDT')
    expect(root.querySelector<HTMLElement>('#sky')!.dataset.sky).toBe('day')
    stop()
  })

  const seeEverything = () => vi.stubGlobal('IntersectionObserver', class {
    constructor(private cb: (e: { isIntersecting: boolean }[]) => void) {}
    observe() { this.cb([{ isIntersecting: true }]) }
    disconnect() {}
  })

  it('retypes the code once seen, and puts it back when stopped and restarted', () => {
    seeEverything()
    const code = root.querySelector('#pcode')!, before = code.textContent
    const stop = startEngine(root)
    expect(code.textContent).not.toBe(before)
    stop()
    startEngine(root)()
    expect(code.querySelectorAll('.kw')).toHaveLength(6)
  })

  it('leaves the code complete when motion is reduced', () => {
    seeEverything()
    vi.stubGlobal('matchMedia', () => Object.assign(new EventTarget(), { matches: true }))
    const before = root.querySelector('#pcode')!.textContent
    const stop = startEngine(root)
    expect(root.querySelector('#pcode')!.textContent).toBe(before)
    stop()
  })

  it('fans the badges out on tap', () => {
    const stop = startEngine(root), badges = root.querySelector<HTMLElement>('#badges')!
    badges.click()
    expect(badges.classList.contains('fan')).toBe(true)
    stop()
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

  it('uses the plain wording', () => {
    const text = root.textContent!
    for (const gone of ['Retired by', 'Lodge a claim', 'APPROVED', 'BY THE APP', 'Slower, isn']) expect(text).not.toContain(gone)
    expect(root.querySelector('#projects h2')!.textContent).toBe('Replaced by software')
    expect(root.querySelector('#talk h2')!.textContent).toBe('Get in touch')
    expect(root.querySelector('#stamp')!.textContent).toBe('PAID')
    expect(reply('contact')).toContain('"Get in touch", at the bottom of this page')
  })

  it('has no dead links', () => {
    const hrefs = [...root.querySelectorAll('a')].map((a) => a.getAttribute('href')!)
    for (const href of hrefs) {
      expect(href).not.toBe('#')
      if (href.startsWith('#')) expect(root.querySelector(href), href).not.toBeNull()
    }
  })
})
