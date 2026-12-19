import { describe, expect, it, vi } from 'vitest'
import { renderToStaticMarkup } from 'react-dom/server'
import TravelLayout from './layout'

vi.mock('next/font/google', () => ({
  Bricolage_Grotesque: () => ({ variable: 'font-display' }),
  JetBrains_Mono: () => ({ variable: 'font-mono' }),
}))
vi.mock('@/components/travel/travel.css', () => ({}))
// A client-side link would carry the travel pages' looser security policy over to the homepage.
vi.mock('next/link', () => ({ default: () => <span data-next-link="" /> }))

describe('TravelLayout', () => {
  it('leaves travel with a plain link, so the homepage loads as a fresh document under its own policy', () => {
    const html = renderToStaticMarkup(<TravelLayout>page</TravelLayout>)
    expect(html).not.toContain('data-next-link')
    expect(html).toMatch(/<nav class="tv-top" aria-label="Site"><a href="\/">← andrwong\.com<\/a><\/nav>/)
  })
})
