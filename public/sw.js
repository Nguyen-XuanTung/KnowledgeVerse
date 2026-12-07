const APP_SHELL_CACHE = 'kv-shell-v2.0';
const OFFLINE_PACK_CACHE = 'kv-offline-packs-v1';
const SHELL_ASSETS = [
  '/',
  '/manifest.webmanifest',
  '/theme-init.js',
  '/icons/logo.svg',
  '/icons/icon-192.png',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(APP_SHELL_CACHE).then((cache) => cache.addAll(SHELL_ASSETS)).then(() => self.skipWaiting()),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys.map((key) => {
          if (key !== APP_SHELL_CACHE && key !== OFFLINE_PACK_CACHE) {
            return caches.delete(key);
          }
          return Promise.resolve(false);
        }),
      ),
    ).then(() => self.clients.claim()),
  );
});

self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;

  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  // Never cache private API endpoints or fresh version descriptor in Service Worker
  if (url.pathname.startsWith('/api/') || url.pathname === '/version.json') return;

  // For navigation requests, network first with app-shell fallback for offline SPA routing
  if (req.mode === 'navigate') {
    event.respondWith(
      fetch(req).catch(async () => {
        const cache = await caches.open(APP_SHELL_CACHE);
        return (await cache.match('/')) || Response.error();
      }),
    );
    return;
  }

  // For /content/* JSON packs: network-first so v1.1 upgrades replace stale v1.0 JSON cleanly while preserving offline fallback
  if (url.pathname.startsWith('/content/')) {
    event.respondWith(
      fetch(req)
        .then((resp) => {
          if (resp.ok) {
            const copy = resp.clone();
            caches.open(OFFLINE_PACK_CACHE).then((c) => c.put(req, copy));
          }
          return resp;
        })
        .catch(async () => {
          const cached = await caches.match(req);
          return cached || Response.error();
        }),
    );
    return;
  }

  // For immutable hashed /assets/* and local media: cache-first with shell update
  event.respondWith(
    caches.match(req).then((cached) => {
      if (cached) return cached;
      return fetch(req).then((resp) => {
        if (resp.ok && (url.pathname.startsWith('/assets/') || url.pathname.startsWith('/icons/') || url.pathname.startsWith('/media/'))) {
          const copy = resp.clone();
          caches.open(APP_SHELL_CACHE).then((c) => c.put(req, copy));
        }
        return resp;
      });
    }),
  );
});
