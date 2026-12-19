// @vitest-environment jsdom
import { beforeEach, describe, expect, it } from 'vitest'
import { renderToStaticMarkup } from 'react-dom/server'
import { getTravelData } from '@/lib/travel/load'
import AlbumList from './AlbumList'

describe('AlbumList', () => {
  beforeEach(() => {
    document.body.innerHTML = renderToStaticMarkup(<AlbumList data={getTravelData()} />)
  })

  it('links each album to its page in order', () => {
    const hrefs = [...document.querySelectorAll('a')].map((a) => a.getAttribute('href'))
    expect(hrefs).toEqual(['/travel/sample-asia-2026', '/travel/sample-europe-2024', '/travel/sample-adelaide'])
  })

  it('starts each link with "Play" and tags it with data-album', () => {
    const links = [...document.querySelectorAll('a')]
    expect(links.map((a) => a.dataset.album)).toEqual(['sample-asia-2026', 'sample-europe-2024', 'sample-adelaide'])
    expect(links[0].textContent).toMatch(/^PlaySample · Asia 2026/)
  })

  it('shows "53 days" for the Asia sample and no day count when days is null', () => {
    const items = [...document.querySelectorAll('li')]
    expect(items[0].textContent).toContain('53 days')
    expect(items[1].textContent).not.toMatch(/days/)
    expect(items[2].textContent).not.toMatch(/days/)
  })

  it('names each album’s countries', () => {
    expect([...document.querySelectorAll('li')][0].textContent).toContain('Japan, South Korea, Thailand, Taiwan')
  })
})
