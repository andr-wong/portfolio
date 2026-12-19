// script-src allows 'unsafe-inline' rather than hashing or nonce-ing
// specific scripts. Both were tried and rejected:
//  - Hashing app/layout.tsx's two known inline scripts isn't enough — Next
//    itself injects additional inline scripts to bootstrap the RSC payload,
//    with content that varies per build/page, so they can't be hash-pinned.
//  - A per-request nonce (via a proxy.ts, this version's renamed
//    middleware.ts) would cover those, but per the Next.js 16 docs a nonce
//    only works on dynamically-rendered pages — it would force the
//    homepage and case-study pages off static generation, a real
//    performance regression for a site that has no user-controlled content
//    rendered as HTML (React escapes by default; the only
//    dangerouslySetInnerHTML calls are this file's two static, self-authored
//    scripts) to justify the trade against.
// Every other directive below is fully locked down, so this still blocks
// external script/object/frame injection, base-tag hijacking, and
// cross-origin form submission — the actual gap this leaves is inline-script
// isolation specifically, not CSP as a whole.

export type CspKind = 'site' | 'travel'

const SITE_DIRECTIVES: readonly (readonly [name: string, value: string])[] = [
  ['default-src', `'self'`],
  ['script-src', `'self' 'unsafe-inline'`],
  ['style-src', `'self' 'unsafe-inline'`],
  ['img-src', `'self' data: https://github.com`],
  ['font-src', `'self'`],
  ['connect-src', `'self'`],
  ['object-src', `'none'`],
  ['base-uri', `'self'`],
  ['form-action', `'self'`],
  ['frame-ancestors', `'none'`],
]

// Travel pages only: the minimum Mapbox GL JS lists in its CSP guide
// (docs.mapbox.com, GL JS guide "Security and testing"): blob workers,
// data:/blob: images, and its API and telemetry hosts. Styles, tiles, glyphs
// and terrain all load from api.mapbox.com. Nothing else is widened.
const TRAVEL_OVERRIDES: Readonly<Record<string, string>> = {
  'img-src': `'self' data: blob: https://github.com`,
  'connect-src': `'self' https://api.mapbox.com https://events.mapbox.com`,
}

const TRAVEL_ADDITIONS: readonly (readonly [name: string, value: string])[] = [['worker-src', 'blob:']]

export function buildCsp(kind: CspKind): string {
  const directives =
    kind === 'site'
      ? SITE_DIRECTIVES
      : [
          ...SITE_DIRECTIVES.map(([name, value]) => [name, TRAVEL_OVERRIDES[name] ?? value] as const),
          ...TRAVEL_ADDITIONS,
        ]
  return directives.map(([name, value]) => `${name} ${value}`).join('; ')
}
