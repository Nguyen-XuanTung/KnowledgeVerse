const BUILD = /* __KV_BUILD__ */ null;
const SHELL_CACHE = `kv-shell-build-${BUILD?.id ?? 'unbuilt'}`;
const OFFLINE_PACK_CACHE = 'kv-offline-packs-v1';
const VISITED_CACHE = 'kv-visited-public-v1';
const SHELL_FILES = new Set(BUILD?.files ?? []);
const isShellCache = (name) => name === 'kv-shell-v3.0' || /^kv-shell-build-[a-f0-9]{20}$/.test(name);

function validStatic(path, response) {
  if (!response?.ok || response.status !== 200 || response.redirected) return false;
  const type = response.headers.get('content-type')?.split(';')[0]?.trim().toLowerCase() ?? '';
  if (path === '/') return type === 'text/html';
  if (path.endsWith('.json')) return type === 'application/json';
  if (path.endsWith('.webmanifest')) return type === 'application/manifest+json' || type === 'application/json';
  if (path.endsWith('.css')) return type === 'text/css';
  if (path.endsWith('.js')) return type === 'text/javascript' || type === 'application/javascript';
  if (/\.(woff2?|ttf)$/.test(path)) return type.startsWith('font/') || type === 'application/octet-stream' || type.startsWith('application/font-');
  return type.startsWith('image/');
}

async function warmShell() {
  if (!BUILD) throw new Error('The offline shell must come from a Vite build.');
  const shell = await caches.open(SHELL_CACHE);
  try {
    // Do not fetch the article library or photos just to install the app.
    for (let i = 0; i < BUILD.files.length; i += 8) {
      const results = await Promise.allSettled(BUILD.files.slice(i, i + 8).map(async (path) => {
        // Versioned assets may already have been downloaded by the foreground page.
        const cache = path.startsWith('/assets/') || path.endsWith('.woff2') ? 'force-cache' : 'reload';
        const response = await fetch(path, { cache, credentials: 'same-origin' });
        if (!validStatic(path, response)) throw new Error(`Incomplete offline shell: ${path}`);
        if (path === '/' && !(await response.clone().text()).includes(BUILD.main)) {
          throw new Error('Offline HTML belongs to another build.');
        }
        if (path.endsWith('.json')) await response.clone().json();
        await shell.put(path, response);
      }));
      const failure = results.find((result) => result.status === 'rejected');
      if (failure) throw failure.reason;
    }
  } catch (error) {
    await caches.delete(SHELL_CACHE);
    throw error;
  }
}

self.addEventListener('install', (event) => {
  // An existing reader stays on the old build until an update is accepted or all tabs close.
  event.waitUntil(warmShell());
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    // Keep one former shell: another tab may still need its hashed lazy chunks.
    const obsolete = (await caches.keys()).filter((name) => isShellCache(name) && name !== SHELL_CACHE);
    await Promise.all(obsolete.slice(0, -1).map((name) => caches.delete(name)));
    await self.clients.claim();
  })());
});

self.addEventListener('message', (event) => {
  if (event.data?.type === 'SKIP_WAITING') {
    event.waitUntil(self.skipWaiting());
  }
  if (event.data?.type === 'KV_OFFLINE_SHELL' && event.ports[0]) {
    const port = event.ports[0];
    event.waitUntil((async () => {
      const shell = await caches.open(SHELL_CACHE);
      // Cache Storage can be evicted after installation. Don't confirm a broken shell.
      const assets = new Set((await shell.keys()).map((request) => new URL(request.url).pathname));
      port.postMessage(BUILD && BUILD.files.every((path) => assets.has(path)) ? BUILD.id : null);
    })().catch(() => port.postMessage(null)));
  }
});

async function matchIn(cache, request, path) {
  try {
    // These are same-origin public files; Vite preview varies module requests by Origin.
    const response = await (await caches.open(cache)).match(request, { ignoreVary: true });
    return validStatic(path, response) ? response : undefined;
  } catch {
    return undefined;
  }
}

function cacheResponse(event, cacheName, request, response) {
  const copy = response.clone();
  event.waitUntil(caches.open(cacheName).then((cache) => cache.put(request, copy)).catch(() => {}));
}

async function cachedOrNetwork(event, request, path) {
  const shell = await matchIn(SHELL_CACHE, request, path);
  if (shell) return shell;
  const pack = await matchIn(OFFLINE_PACK_CACHE, request, path);
  if (pack) return pack;

  // A pre-update tab may request a hashed asset still owned by the previous build.
  if (path.startsWith('/assets/')) {
    const previous = (await caches.keys().catch(() => [])).filter((name) => isShellCache(name) && name !== SHELL_CACHE).at(-1);
    if (previous) {
      const cached = await matchIn(previous, request, path);
      if (cached) return cached;
    }
  }
  const visited = await matchIn(VISITED_CACHE, request, path);
  if (visited) return visited;

  // Continue caching a same-origin image even when its document starts to navigate away.
  const response = await fetch(new Request(request, { signal: null }));
  if (validStatic(path, response)) cacheResponse(event, SHELL_FILES.has(path) ? SHELL_CACHE : VISITED_CACHE, request, response);
  return response;
}

async function contentResponse(event, request, path) {
  if (SHELL_FILES.has(path)) {
    const catalog = await matchIn(SHELL_CACHE, request, path);
    if (catalog) return catalog;
  }
  let response;
  try {
    response = await fetch(request);
    if (validStatic(path, response)) {
      cacheResponse(event, VISITED_CACHE, request, response);
      return response;
    }
  } catch {
    // Try only this app's saved public data.
  }
  const pack = await matchIn(OFFLINE_PACK_CACHE, request, path);
  if (pack) return pack;
  const visited = await matchIn(VISITED_CACHE, request, path);
  if (visited) return visited;
  if (response) return response;
  return new Response(null, { status: 503, headers: { 'X-KV-Offline-Miss': '1' } });
}

async function navigationResponse(request) {
  const shell = await matchIn(SHELL_CACHE, '/', '/');
  if (shell) return shell;
  try {
    return await fetch(request);
  } catch {
    return new Response(`<!doctype html>
<html lang="vi"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>KnowledgeVerse đang ngoại tuyến</title>
<main><h1>Chưa mở được KnowledgeVerse</h1>
<p>Bộ nhớ ngoại tuyến có thể chưa sẵn sàng hoặc đã được trình duyệt dọn. Kết nối mạng rồi mở lại ứng dụng.</p>
<a href="/">Mở trang Hôm nay</a></main></html>`, {
      status: 503,
      headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' },
    });
  }
}

self.addEventListener('fetch', (event) => {
  const request = event.request;
  if (request.method !== 'GET') return;
  const { origin, pathname: path } = new URL(request.url);
  if (origin !== self.location.origin || path === '/version.json' || path === '/api' || path.startsWith('/api/')) return;

  // Pack downloads verify and store their own fresh or known-good copies.
  if (request.headers.get('X-KV-Pack') === '1') return;

  if (request.mode === 'navigate') {
    // Use the HTML belonging to this controller, never newer HTML with older JS.
    event.respondWith(navigationResponse(request));
  } else if (path.startsWith('/content/')) {
    event.respondWith(contentResponse(event, request, path));
  } else if (SHELL_FILES.has(path) || ['/assets/', '/icons/', '/media/', '/fonts/'].some((prefix) => path.startsWith(prefix))) {
    event.respondWith(cachedOrNetwork(event, request, path));
  }
});
