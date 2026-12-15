import type { NextConfig } from 'next'
import { resolve } from 'node:path'

function origin(value: string) {
  const url = new URL(value)
  if (!['http:', 'https:'].includes(url.protocol) || url.username || url.password || url.pathname !== '/' || url.search || url.hash) {
    throw new Error('FEOK upstream settings must be HTTP origins without credentials or paths.')
  }
  return url.origin
}

const api = origin(process.env.FEOK_API_ORIGIN || 'http://127.0.0.1:18000')
const legacy = origin(process.env.FEOK_LEGACY_ORIGIN || 'http://127.0.0.1:13000')
const legacyPaths = [
  '/admin/:path*', '/checkout', '/orders', '/payment/:path*',
  '/pages/:path*', '/docs', '/status', '/announcements/:path*',
  '/domain-health', '/sponsor', '/report', '/whois/:path*', '/acceptable-use',
  '/pending-domains', '/profile', '/invitations', '/coupons',
]
const legacyAssets = [
  '/assets/:path*', '/fonts/:path*', '/brand/:path*', '/favicon.ico',
  '/favicon-16x16.png', '/favicon-32x32.png', '/apple-touch-icon.png',
  '/icon.svg', '/icon-192.png', '/icon-512.png', '/site.webmanifest', '/og-image-1200x630.png',
]

const config: NextConfig = {
  turbopack: { root: resolve(process.cwd(), '..') },
  poweredByHeader: false,
  devIndicators: false,
  agentRules: false,
  experimental: { agentUpgrade: false },
  async headers() {
    return [{
      source: '/auth/callback',
      headers: [
        { key: 'Referrer-Policy', value: 'no-referrer' },
        { key: 'Cache-Control', value: 'no-store' },
      ],
    }]
  },
  async rewrites() {
    return {
      beforeFiles: [
        { source: '/api/:path*', destination: `${api}/api/:path*` },
        { source: '/health', destination: `${api}/health` },
        {
          source: '/domains',
          has: [{ type: 'query', key: 'legacy', value: '1' }],
          destination: `${legacy}/domains`,
        },
        ...legacyAssets.map(source => ({ source, destination: legacy + source })),
      ],
      afterFiles: [],
      fallback: legacyPaths.map(source => ({ source, destination: legacy + source })),
    }
  },
}

export default config
