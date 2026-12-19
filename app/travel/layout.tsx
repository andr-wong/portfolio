import type { Metadata } from 'next'
import { Bricolage_Grotesque, JetBrains_Mono } from 'next/font/google'
import ForceDark from '@/components/travel/ForceDark'
import '@/components/travel/travel.css'

const display = Bricolage_Grotesque({ subsets: ['latin'], axes: ['opsz'], variable: '--font-display', display: 'swap' })
const mono = JetBrains_Mono({ subsets: ['latin'], variable: '--font-mono', display: 'swap' })

// Phase 1: keep the pages out of search until the real photos are in.
export const metadata: Metadata = { robots: { index: false, follow: false } }

export default function TravelLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className={`tv ${display.variable} ${mono.variable}`}>
      <ForceDark />
      <nav className="tv-top" aria-label="Site">
        {/* eslint-disable-next-line @next/next/no-html-link-for-pages -- a full page load on purpose: the homepage must get its own security policy, not travel's looser one */}
        <a href="/">← andrwong.com</a>
      </nav>
      {children}
    </div>
  )
}
