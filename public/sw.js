// Saves every file of the app on the first visit, so the 3D map opens without internet.
// "precache.json" is written by the build and lists all files with one version.
const PREFIX = 'zhaiylym-'

self.addEventListener('install', (event) => {
  event.waitUntil(
    (async () => {
      const { version, files } = await (await fetch('./precache.json', { cache: 'no-store' })).json()
      const cache = await caches.open(PREFIX + version)
      await cache.addAll(files.map((f) => new Request(f, { cache: 'reload' })))
      await self.skipWaiting()
    })(),
  )
})

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      const keys = (await caches.keys()).filter((k) => k.startsWith(PREFIX)).sort()
      await Promise.all(keys.slice(0, -1).map((k) => caches.delete(k)))
      await self.clients.claim()
    })(),
  )
})

self.addEventListener('fetch', (event) => {
  const { request } = event
  const url = new URL(request.url)
  if (request.method !== 'GET' || url.origin !== location.origin) return
  const saved = () => caches.match(request, { ignoreVary: true, ignoreSearch: true })
  // Pages: newest first, saved copy without internet. Everything else: saved copy first.
  if (request.mode === 'navigate') event.respondWith(fetch(request).catch(async () => (await saved()) ?? (await caches.match('./')) ?? Response.error()))
  else event.respondWith(saved().then((hit) => hit ?? fetch(request)))
})
