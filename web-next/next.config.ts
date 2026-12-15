import type { NextConfig } from 'next'

function origin(value: string) {
  const url = new URL(value)
  if (!['http:', 'https:'].includes(url.protocol) || url.username || url.password || url.pathname !== '/' || url.search || url.hash) {
    throw new Error('FEOK upstream settings must be HTTP origins without credentials or paths.')
  }
  return url.origin
}

const api = origin(process.env.FEOK_API_ORIGIN || 'http://127.0.0.1:18000')
const config: NextConfig = {
  output: 'standalone',
  turbopack: { root: process.cwd() },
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
      ],
      afterFiles: [],
      fallback: [],
    }
  },
}

export default config
