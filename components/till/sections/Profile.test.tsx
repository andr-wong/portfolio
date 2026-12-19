// @vitest-environment jsdom
import { beforeEach, describe, expect, it } from 'vitest'
import { renderToStaticMarkup } from 'react-dom/server'
import Profile from './Profile'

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
      'Finishing my degree, starting at Deloitte, still building for church.',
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
