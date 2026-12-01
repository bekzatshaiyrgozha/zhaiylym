// Saves every file of the app after the first visit, so it opens without internet.
const CACHE = 'zhaiylym-v1'

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE).then((c) => c.addAll(['./', './manifest.webmanifest', './icon.svg'])).then(() => self.skipWaiting()))
})

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()),
  )
})

self.addEventListener('message', (event) => {
  if (event.data?.type === 'CACHE') event.waitUntil(caches.open(CACHE).then((c) => c.addAll(event.data.urls)))
})

self.addEventListener('fetch', (event) => {
  const { request } = event
  if (request.method !== 'GET' || new URL(request.url).origin !== location.origin) return
  event.respondWith(
    fetch(request)
      .then((response) => {
        if (response.ok) {
          const copy = response.clone()
          caches.open(CACHE).then((c) => c.put(request, copy))
        }
        return response
      })
      .catch(() => caches.match(request, { ignoreVary: true }).then((hit) => hit || (request.mode === 'navigate' ? caches.match('./') : Response.error()))),
  )
})
