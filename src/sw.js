/* Service worker: keeps the theatre in the browser for offline visits.
   Navigations go to the network first and the answer is passed through untouched, so a 404 stays a 404.
   Only when the network is gone does it answer from the cache: the real page if it was saved, otherwise the
   theatre itself, still with status 404. __PRECACHE__ and __VERSION__ are filled in by scripts/build.mjs. */
/* global __PRECACHE__, __VERSION__ */

const CACHE = `understudy-${__VERSION__}`;
const PRECACHE = __PRECACHE__;
const THEATRE = '/__understudy-theatre';

self.addEventListener('install', (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(CACHE);
      await cache.addAll(PRECACHE);
      // Any missing address returns the theatre with status 404; keep one copy for offline use.
      const theatre = await fetch('/__the-understudy-keeps-a-copy-of-this-404-for-offline', { cache: 'no-store' });
      if (theatre.status === 404) await cache.put(THEATRE, theatre);
      await self.skipWaiting();
    })(),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      for (const key of await caches.keys()) {
        if (key.startsWith('understudy-') && key !== CACHE) await caches.delete(key);
      }
      await self.clients.claim();
    })(),
  );
});

async function offlineAnswer(url) {
  const cache = await caches.open(CACHE);
  const page = await cache.match(url.pathname, { ignoreSearch: true });
  if (page) return page;
  const theatre = await cache.match(THEATRE);
  if (theatre) {
    return new Response(await theatre.blob(), { status: 404, statusText: 'Not Found', headers: { 'Content-Type': 'text/html; charset=utf-8' } });
  }
  return new Response('Offline, and the theatre was not saved yet.', { status: 503, headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
}

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  if (request.mode === 'navigate') {
    event.respondWith(fetch(request).catch(() => offlineAnswer(url)));
    return;
  }

  if (url.pathname.startsWith('/assets/')) {
    event.respondWith(
      caches.match(request).then(
        (hit) =>
          hit ||
          fetch(request).then((res) => {
            if (res.ok) caches.open(CACHE).then((cache) => cache.put(request, res.clone()));
            return res;
          }),
      ),
    );
  }
});
