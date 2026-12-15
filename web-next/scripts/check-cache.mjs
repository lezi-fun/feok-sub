// Run against a production build. No session, token or third-party OAuth request is needed.
import assert from 'node:assert/strict'

const origin = new URL(process.argv[2] || 'http://127.0.0.1:3001').origin
const paths = [
  '/login', '/auth/callback', '/dashboard', '/domains', '/pending-domains',
  '/orders', '/checkout', '/payment/success', '/payment/failure', '/profile',
  '/coupons', '/invitations', '/admin', '/admin/domains',
]

for (const path of paths) {
  for (const rsc of [false, true]) {
    const label = path + (rsc ? ' (RSC)' : ' (HTML)')
    const response = await fetch(origin + path + (rsc ? '?_rsc' : ''), {
      headers: rsc ? { RSC: '1' } : { Accept: 'text/html' },
      redirect: 'manual',
      signal: AbortSignal.timeout(10000),
    })
    await response.body?.cancel()
    assert.equal(response.status, 200, label)
    const type = response.headers.get('content-type')?.split(';')[0]
    assert.equal(type, rsc ? 'text/x-component' : 'text/html', label)
    const policy = response.headers.get('cache-control') || ''
    assert.match(policy, /\bno-store\b/i, label + ' returned ' + policy)
    assert.doesNotMatch(policy, /\bs-maxage=[1-9]/i, label + ' returned ' + policy)
    if (path === '/auth/callback') {
      assert.equal(response.headers.get('referrer-policy'), 'no-referrer', label)
    }
  }
}

console.log('Verified HTML and RSC cache headers on ' + paths.length + ' routes at ' + origin)
