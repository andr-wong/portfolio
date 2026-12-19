import type { NextConfig } from 'next'
import { buildCsp } from './lib/csp'

const SECURITY_HEADERS = [
  { key: 'X-Frame-Options', value: 'DENY' },
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  {
    key: 'Permissions-Policy',
    value: 'camera=(), microphone=(), geolocation=(), interest-cohort=()',
  },
]

const nextConfig: NextConfig = {
  // Turbopack is the default in Next.js 16
  turbopack: {},

  async headers() {
    // Later entries override earlier ones for the same header key (see the
    // `headers` reference, "Header Overriding Behavior"), so the travel
    // entries replace the site-wide Content-Security-Policy on those paths.
    return [
      {
        source: '/:path*',
        headers: [...SECURITY_HEADERS, { key: 'Content-Security-Policy', value: buildCsp('site') }],
      },
      {
        source: '/travel',
        headers: [{ key: 'Content-Security-Policy', value: buildCsp('travel') }],
      },
      {
        source: '/travel/:path*',
        headers: [{ key: 'Content-Security-Policy', value: buildCsp('travel') }],
      },
    ]
  },
}

export default nextConfig
