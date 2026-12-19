// @vitest-environment jsdom
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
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
    expect(code.textContent).not.toBe(before)
    stop()
    vi.stubGlobal('IntersectionObserver', class { observe() {} disconnect() {} }) // not seen this time
    const stopAgain = startEngine(root)
    expect(code.textContent).toBe(before)
    stopAgain()
  })

  it('holds the code block height while it types, so the page below does not jump', () => {
    seeEverything()
    const stop = startEngine(root)
    expect(root.querySelector<HTMLElement>('#pcode')!.style.minHeight).not.toBe('')
    stop()
  })

  it('draws the two checklist phones on the Sunday Setup card', () => {
    const stop = startEngine(root)
    expect(root.querySelectorAll('#miniSst .ph')).toHaveLength(2)
    expect(root.querySelectorAll('#miniSst .ph .it.on')).toHaveLength(6)
    stop()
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

describe('stylesheet', () => {
  const css = readFileSync(join(__dirname, '../till.css'), 'utf8')
  it('keeps the display font on headings and body copy', () => {
    expect(css).toMatch(/:is\(h1, h2, h3, h4, \.lede[^{]*\) \{ font-family: var\(--disp\); \}/)
  })
  it('only applies hover styles where a pointer can hover', () => {
    const ungated = css.split('\n').filter((line) => line.includes(':hover') && !line.includes('(hover: hover) and (pointer: fine)'))
    expect(ungated).toEqual([])
  })
  it('gives buttons a pressed state', () => {
    expect(css).toMatch(/\.v7 :is\([^)]*\.btn[^)]*\):active \{ scale: \.97; \}/)
  })
  it('floats the phone further than the tablet behind it', () => {
    const lift = (dev: string) => Number(css.match(new RegExp(`\\.p-hero \\.${dev} \\{[^}]*--lift: -(\\d+)px`))?.[1])
    expect(lift('phone')).toBeGreaterThan(lift('tablet'))
  })
  it('holds the devices still for people who ask for less motion', () => {
    expect(css).toMatch(/prefers-reduced-motion: reduce\) \{\s*\.v7 \.p-hero :is\(\.dev, \.shade\)[^}]*animation: none/)
  })
  it('keeps the rules that live markup depends on', () => {
    for (const rule of ['.v7 .shifts:focus-visible {', '.v7 .ph .it.on .bx {', '.v7 .mini-sst .ph {']) expect(css).toContain(rule)
  })
})
