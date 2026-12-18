// Sukhan service worker: makes the app open offline.
// The build step (see vite.config.ts) fills in VERSION and PRECACHE.
const VERSION = /*VERSION*/ 'dev';
const PRECACHE = /*PRECACHE*/ [];
const CACHE = `sukhan-${VERSION}`;
const SCOPE = self.registration.scope;

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE)
      .then((cache) => cache.addAll(PRECACHE.map((path) => new URL(path, SCOPE).href)))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(keys.filter((key) => key.startsWith('sukhan-') && key !== CACHE).map((key) => caches.delete(key))),
      )
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (event) => {
  const {request} = event;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  if (request.mode === 'navigate') {
    // Open the newest page when online, the saved page when offline or slow.
    event.respondWith(
      new Promise((resolve) => {
        const fallback = () =>
          caches.match(new URL('index.html', SCOPE).href).then((cached) => cached || Response.error());
        const timer = setTimeout(() => fallback().then(resolve), 4000);
        fetch(request)
          .then((response) => {
            clearTimeout(timer);
            const copy = response.clone();
            caches.open(CACHE).then((cache) => cache.put(new URL('index.html', SCOPE).href, copy));
            resolve(response);
          })
          .catch(() => {
            clearTimeout(timer);
            fallback().then(resolve);
          });
      }),
    );
    return;
  }

  // Files with a hash in their name never change, so the saved copy is always right.
  event.respondWith(
    caches.match(request).then(
      (cached) =>
        cached ||
        fetch(request).then((response) => {
          if (response.ok) {
            const copy = response.clone();
            caches.open(CACHE).then((cache) => cache.put(request, copy));
          }
          return response;
        }),
    ),
  );
});
