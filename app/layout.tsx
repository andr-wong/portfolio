import type { Metadata, Viewport } from 'next'
import { Source_Serif_4, IBM_Plex_Mono } from 'next/font/google'
import { SpeedInsights } from "@vercel/speed-insights/next"
import { Analytics } from "@vercel/analytics/next"
import { BENTO } from '@/components/bento/data'
import './globals.css'

const sourceSerif4 = Source_Serif_4({
  subsets: ['latin'],
  style: ['normal', 'italic'],
  weight: ['400', '500', '600', '700'],
  variable: '--ff-source-serif',
  display: 'swap',
  preload: false, // only the case studies and 404 use the old fonts; the homepage never downloads them
})

const ibmPlexMono = IBM_Plex_Mono({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--ff-ibm-plex-mono',
  display: 'swap',
  preload: false,
})

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? 'https://andrwong.com'

const TITLE = 'Andrew Wong · Software Engineer'
const SHORT_DESCRIPTION =
  'Computer science graduate from Adelaide University, specialising in software engineering and AI.'

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: TITLE,
  description:
    'Portfolio of Andrew Wong, Computer science graduate from Adelaide University, specialising in software engineering and AI. Adelaide / Remote.',
  alternates: {
    canonical: SITE_URL,
    types: { 'application/rss+xml': '/feed.xml' },
  },
  openGraph: {
    title: TITLE,
    description: SHORT_DESCRIPTION,
    url: SITE_URL,
    siteName: 'Andrew Wong',
    type: 'website',
  },
  // opengraph-image.tsx and twitter-image are separate file conventions in
  // Next.js — declaring this explicitly (rather than assuming Open Graph
  // tags are enough) is what makes X/Twitter reliably render the same
  // preview card as LinkedIn/Slack/iMessage instead of falling back to a
  // generic link.
  twitter: {
    card: 'summary_large_image',
    title: TITLE,
    description: SHORT_DESCRIPTION,
    images: ['/opengraph-image'],
  },
}

// The light paper colour, matching :root[data-mode="light"] in globals.css —
// just the default for the instant before THEME_INIT (below) corrects it to
// whichever theme actually applies. A plain string (not a
// prefers-color-scheme media array) so there's exactly one
// <meta name="theme-color"> element for THEME_INIT and prefs.ts's
// setMetaThemeColor to update, rather than several conditionally-active ones
// that could disagree with the resolved (possibly manually-toggled) theme.
export const viewport: Viewport = {
  themeColor: '#f6f4ef',
}

// Runs before first paint so a returning visitor never sees the default
// theme flash before React hydrates and applies their stored choice. Falls
// back to the OS preference when nothing has been stored yet. Also updates
// <meta name="theme-color"> to match, for the same reason (see viewport,
// above) — kept in sync afterwards by prefs.ts's setMetaThemeColor whenever
// the visitor toggles the in-site theme.
const THEME_INIT = `try{var m=localStorage.getItem('aw-mode');if(m!=='light'&&m!=='dark'){m=matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light'}document.documentElement.dataset.mode=m;var t=document.querySelector('meta[name="theme-color"]');if(t)t.setAttribute('content',m==='dark'?'#131315':'#f6f4ef')}catch(e){document.documentElement.dataset.mode='light'}`

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html
      lang="en"
      className={`${sourceSerif4.variable} ${ibmPlexMono.variable}`}
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT }} />
      </head>
      <body>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify({
              '@context': 'https://schema.org',
              '@type': 'Person',
              name: `${BENTO.name[0]} ${BENTO.name[1]}`,
              url: SITE_URL,
              email: `mailto:${BENTO.contact.email}`,
              jobTitle: 'Software Engineer',
              address: {
                '@type': 'PostalAddress',
                addressLocality: 'Adelaide',
                addressRegion: 'SA',
                addressCountry: 'AU',
              },
              sameAs: [BENTO.contact.github, BENTO.contact.linkedin],
            }),
          }}
        />
        {children}
        <SpeedInsights />
        <Analytics />
      </body>
    </html>
  )
}
