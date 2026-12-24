/**
 * Skill Swap service worker (Sprint 11 — offline support).
 *
 * - Navigations: network first, falling back to the cached app shell offline.
 * - Hashed build assets (/assets/*), icons, fonts: cache first (immutable).
 * - Firebase / Google APIs are never cached here; Firestore has its own
 *   IndexedDB offline cache.
 */
const VERSION = 'skillswap-v3';
const SHELL = ['/', '/index.html', '/manifest.webmanifest', '/favicon.svg', '/icons/icon-192.png'];

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(VERSION).then(async (cache) => {
    await cache.addAll(SHELL);
    const page = await (await cache.match('/index.html')).text(); // blank offline without the files it names
    await cache.addAll([...new Set(page.match(/\/assets\/[\w.-]+/g))]);
  }).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== VERSION).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

const isStaticAsset = (url) =>
  url.origin === self.location.origin && (url.pathname.startsWith('/assets/') || url.pathname.startsWith('/icons/') || url.pathname === '/favicon.svg');

const isFont = (url) => url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com';

const isPage = (response) => (response.headers.get('content-type') || '').includes('text/html');

// An update removes the old files. Asking for one gets a page or an error back,
// and keeping that under the file's name would break the file for good.
const isFile = (response) => response.type === 'opaque' || (response.ok && !isPage(response));

const fetchFile = async (request) => {
  let response = await fetch(request);
  // The browser may have kept a wrong answer from before, so ask the server itself
  if (!isFile(response)) response = await fetch(request, { cache: 'reload' });
  if (isFile(response)) {
    const copy = response.clone();
    caches.open(VERSION).then((cache) => cache.put(request, copy));
  }
  return response;
};

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);

  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request)
        .then((response) => {
          if (response.ok && isPage(response)) {
            const copy = response.clone();
            caches.open(VERSION).then((cache) => cache.put('/index.html', copy));
          }
          return response;
        })
        .catch(() => caches.match('/index.html'))
    );
    return;
  }

  if (isStaticAsset(url) || isFont(url)) {
    event.respondWith(caches.match(request).then((cached) => cached || fetchFile(request)));
  }
});
