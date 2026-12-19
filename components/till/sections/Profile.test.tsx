// @vitest-environment jsdom
import { beforeEach, describe, expect, it } from 'vitest'
import { renderToStaticMarkup } from 'react-dom/server'
import Profile from './Profile'
import { ROUTE_PATH, STOPS, toXY } from './tripRoute'
import Retired from './Retired'

describe('short profile grid', () => {
  beforeEach(() => { document.body.innerHTML = renderToStaticMarkup(<Profile />) })

  it('shows the agreed sentences', () => {
    const text = [...document.querySelectorAll('.pgrid .card h3')].map((h) => h.textContent)
    expect(text).toEqual([
      'I turn jobs people do by hand into software.',
      'Shift work since 2019.',
      '53 days solo across Asia, planned in an app I built for it.',
      'Most of what I build is for my church.',
      'Manual jobs I’ve replaced.',
      'Got a job that’s still done by hand?',
      'Graduated in 2026, starting at Deloitte, still building for church.',
    ])
    expect(document.querySelector('.p-now #clock')?.textContent).toBe('--:--')
  })

  it('marks driver matching as next, not replaced', () => {
    const jobs = [...document.querySelectorAll('.p-jobs li')]
    expect(jobs.filter((li) => li.classList.contains('done')).map((li) => li.textContent)).toEqual(['WhatsApp head counts', 'laminated checklist', 'Excel claim form'])
    expect(document.querySelector('.p-jobs li.next')?.textContent).toBe('next: weekly driver matching')
  })

  it('links the ask card to the contact form', () => {
    expect(document.querySelector('.p-ask a')?.getAttribute('href')).toBe('#talk')
    expect(document.querySelector('.p-ask a')?.textContent).toBe('Tell me about it ›')
  })
})

describe('device pictures', () => {
  beforeEach(() => { document.body.innerHTML = renderToStaticMarkup(<Profile />) })
  const shot = (sel: string) => {
    const img = document.querySelector(sel)!
    return { src: decodeURIComponent(img.getAttribute('src')!), ratio: Number(img.getAttribute('width')) / Number(img.getAttribute('height')) }
  }

  it('puts a phone-shaped capture in the phone, under a status bar and camera island', () => {
    const { src, ratio } = shot('.p-hero .phone .screen img')
    expect(src).toContain('/work/headcount-phone-screen.png')
    expect(ratio).toBeCloseTo(390 / 844, 2)
    expect(document.querySelector('.p-hero .phone .screen .island')).not.toBeNull()
    expect(document.querySelector('.p-hero .phone .screen .status')?.textContent).toContain('9:15')
  })

  it('gives each device its own shadow so it can soften as the device lifts', () => {
    expect(document.querySelectorAll('.p-hero .rig > .shade + .dev')).toHaveLength(2)
  })

  it('puts a tablet-shaped capture in the tablet', () => {
    const { src, ratio } = shot('.p-hero .tablet .screen img')
    expect(src).toContain('/work/reimbursement-tablet.png')
    expect(ratio).toBeCloseTo(1180 / 820, 2)
  })
})

describe('trip route', () => {
  beforeEach(() => { document.body.innerHTML = renderToStaticMarkup(<Profile />) })

  it('draws the stops of the real trip, in the order they were visited', () => {
    expect(STOPS.map((s) => s.name)).toEqual(['Johor Bahru', 'Beijing', 'Xi’an', 'Chongqing', 'Zhangjiajie', 'Shanghai', 'Taipei', 'Seoul', 'Busan', 'Jeju', 'Tokyo', 'Kyoto', 'Hiroshima'])
    expect(document.querySelectorAll('.p-trip .route circle')).toHaveLength(STOPS.length)
    expect([...document.querySelectorAll('.p-trip .route text')].map((t) => t.textContent)).toEqual(STOPS.map((s) => s.name))
  })

  it('places each stop from its longitude and latitude', () => {
    const [beijing, tokyo, johor] = ['Beijing', 'Tokyo', 'Johor Bahru'].map((n) => toXY(STOPS.find((s) => s.name === n)!))
    expect(beijing[1]).toBeLessThan(tokyo[1]) // Beijing is further north
    expect(tokyo[0]).toBeGreaterThan(beijing[0]) // and Tokyo further east
    expect(johor[1]).toBeGreaterThan(tokyo[1]) // Johor Bahru is near the equator
  })

  it('starts in Johor Bahru and finishes back in Tokyo', () => {
    const at = (n: string) => toXY(STOPS.find((s) => s.name === n)!).join(' ')
    expect(ROUTE_PATH.startsWith(`M${at('Johor Bahru')}`)).toBe(true)
    expect(ROUTE_PATH.endsWith(at('Tokyo'))).toBe(true)
    expect(document.querySelector('.p-trip .route')?.getAttribute('aria-label')).toContain('Johor Bahru and Singapore, Beijing')
  })
})

describe('projects section', () => {
  it('keeps every project on the page', () => {
    document.body.innerHTML = renderToStaticMarkup(<Retired />)
    const names = [...document.querySelectorAll('.proj h3')].map((h) => h.firstChild!.textContent!.trim())
    expect(names).toEqual(['Reimbursement Portal', 'Headcount', 'Sunday Setup Checklist', 'Trip Planner', 'Mapster', 'HCF Transport Calculator', 'AI Text Detector', 'Piano Model'])
    expect(document.querySelector('#roll')).not.toBeNull()
  })
})
