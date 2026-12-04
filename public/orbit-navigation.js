/* global self, caches, fetch, URL, AbortController, setTimeout, clearTimeout, Response */
// Runs before Workbox registers its precache routes. HTML navigation only:
// online-first; offline falls back to this worker's existing precache.
// No runtime cache, no storage clearing, no cross-app or API interception.
const orbitScope = self.registration.scope
const orbitIndex = new URL('index.html', orbitScope).href
self.addEventListener('fetch', event => {
  const request = event.request
  if (request.mode !== 'navigate' || request.method !== 'GET') return
  const url = new URL(request.url)
  if (!url.href.startsWith(orbitScope)) return
  // Avoid taking over unrelated URLs or files. ORBIT uses root + hash/query.
  const root = new URL(orbitScope)
  if (url.pathname !== root.pathname && url.pathname !== new URL(orbitIndex).pathname) return
  event.respondWith((async () => {
    const controller = new AbortController()
    const timer = setTimeout(() => controller.abort(), 4500)
    try {
      const response = await fetch(request, {cache:'no-store', signal:controller.signal})
      if (response.ok) return response
    } catch { /* offline or bounded network timeout */ }
    finally { clearTimeout(timer) }
    const cached = await caches.match(orbitIndex, {
      cacheName:'workbox-precache-v2-' + orbitScope, ignoreSearch:true,
    })
    return cached || new Response('TaskRing is offline. Reconnect and open again.', {
      status:503, headers:{'Content-Type':'text/plain; charset=utf-8'},
    })
  })())
})
