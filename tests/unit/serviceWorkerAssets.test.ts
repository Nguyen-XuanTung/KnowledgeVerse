import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { describe, expect, it, vi } from 'vitest';

const files = ['/', '/assets/entry-1234.js', '/content/v2/index.json', '/theme-init.js'];
const id = '1'.repeat(20);
const shell = `kv-shell-build-${id}`;
const knownOld = 'kv-shell-v3.0';
const lastBuild = `kv-shell-build-${'2'.repeat(20)}`;
const visited = 'kv-visited-public-v1';
const pack = 'kv-offline-packs-v1';

function blob(body: string, type: string) {
  return new Response(body, { headers: { 'Content-Type': type } });
}

function loadWorker({ cached = {}, fetcher = vi.fn(), names = [] }: {
  cached?: Record<string, Response>;
  fetcher?: ReturnType<typeof vi.fn>;
  names?: string[];
} = {}) {
  const listeners = new Map<string, (event: unknown) => void>();
  const put = vi.fn().mockResolvedValue(undefined);
  const remove = vi.fn().mockResolvedValue(true);
  const claim = vi.fn().mockResolvedValue(undefined);
  const activateEarly = vi.fn().mockResolvedValue(undefined);
  const fallback = vi.fn().mockRejectedValue(new Error('Must not inspect foreign caches'));
  const source = readFileSync('public/sw.js', 'utf8').replace('/* __KV_BUILD__ */ null', JSON.stringify({ id, main: '/assets/entry-1234.js', files }));
  runInNewContext(source, {
    self: {
      location: { origin: 'https://kv.test' },
      addEventListener: (name: string, fn: (event: unknown) => void) => listeners.set(name, fn),
      clients: { claim },
      skipWaiting: activateEarly,
    },
    caches: {
      match: fallback,
      delete: remove,
      keys: async () => names,
      open: async (key: string) => ({
        put,
        match: async (req: string | Request) => cached[key + ':' + (typeof req === 'string' ? req : new URL(req.url).pathname)],
      }),
    },
    Request, Response, URL, fetch: fetcher,
  });

  function trigger(name: string, extra = {}) {
    const pending: Promise<unknown>[] = [];
    let response: Promise<Response> | undefined;
    listeners.get(name)?.({
      ...extra,
      respondWith: (value: Promise<Response>) => { response = value; },
      waitUntil: (value: Promise<unknown>) => { pending.push(value); },
    });
    return {
      respond: async () => {
        const received = await response;
        await Promise.all(pending);
        return { received, writesKeptAlive: pending.length };
      },
    };
  }

  function request(path: string, init?: RequestInit) {
    return trigger('fetch', { request: new Request('https://kv.test' + path, init) }).respond();
  }
  return { trigger, request, fetcher, put, claim, remove, fallback, activateEarly };
}

describe('offline app shell', () => {
  it('does not activate a partial build when a missing route chunk returns HTML', async () => {
    const sw = loadWorker({
      fetcher: vi.fn(async (path: string) => path === '/'
        ? blob('<script src="/assets/entry-1234.js"></script>', 'text/html')
        : path.endsWith('.json') ? Response.json({}) : blob('<html>', 'text/html')),
    });
    await expect(sw.trigger('install').respond()).rejects.toThrow('Incomplete offline shell');
    expect(sw.remove).toHaveBeenCalledWith(shell);
    expect(sw.activateEarly).not.toHaveBeenCalled();
  });

  it('rejects HTML from another deployment even if it has the right content type', async () => {
    const sw = loadWorker({ fetcher: vi.fn(async () => blob('<script src="/assets/old.js"></script>', 'text/html')) });
    await expect(sw.trigger('install').respond()).rejects.toThrow('Offline HTML belongs to another build');
    expect(sw.remove).toHaveBeenCalledWith(shell);
  });

  it('waits to activate and sweeps only known app shell names on activation', async () => {
    const sw = loadWorker({
      fetcher: vi.fn(async (path: string) => {
        if (path === '/') return blob('<script src="/assets/entry-1234.js"></script>', 'text/html');
        if (path.endsWith('.json')) return Response.json({});
        return blob('export {};', 'application/javascript');
      }),
      names: [knownOld, 'kv-shell-unrelated', 'other-app', pack, visited, lastBuild, shell],
    });
    await sw.trigger('install').respond();
    expect(sw.put).toHaveBeenCalledTimes(files.length);
    expect(sw.activateEarly).not.toHaveBeenCalled();
    await sw.trigger('activate').respond();
    expect(sw.remove).toHaveBeenCalledExactlyOnceWith(knownOld);
    expect(sw.claim).toHaveBeenCalledOnce();
  });

  it('serves the controller’s HTML and does not fetch newer HTML before activation', async () => {
    const sw = loadWorker({ cached: { [shell + ':/']: blob('old shell', 'text/html') } });
    const navigation = sw.trigger('fetch', { request: new Proxy(new Request('https://kv.test/story/id'), {
      get(target, property) { return property === 'mode' ? 'navigate' : Reflect.get(target, property, target); },
    }) });
    expect(await (await navigation.respond()).received?.text()).toBe('old shell');
    expect(sw.fetcher).not.toHaveBeenCalled();
  });

  it('keeps an asset cache write alive even when a foreground image request was cancelled', async () => {
    const controller = new AbortController();
    controller.abort();
    const fetcher = vi.fn(async (request: Request) => {
      if (request.signal.aborted) throw new Error('Page navigation cancelled the request');
      return blob('figure', 'image/jpeg');
    });
    const sw = loadWorker({ fetcher });
    const result = await sw.request('/media/figure.jpg', { signal: controller.signal });
    expect(await result.received?.text()).toBe('figure');
    expect(result.writesKeptAlive).toBe(1);
    expect(sw.put).toHaveBeenCalledOnce();
  });

  it('cannot satisfy an offline content miss from another app or with HTML from an old pack', async () => {
    const path = '/content/v2/categories/missing.json';
    const sw = loadWorker({
      fetcher: vi.fn().mockRejectedValue(new TypeError('Network unavailable')),
      cached: {
        ['other-app:' + path]: Response.json({ secretFixture: true }),
        [pack + ':' + path]: blob('<html>', 'text/html'),
      },
    });
    const result = await sw.request(path);
    expect(result.received?.status).toBe(503);
    expect(result.received?.headers.get('X-KV-Offline-Miss')).toBe('1');
    expect(sw.fallback).not.toHaveBeenCalled();
  });

  it('falls back to a valid pack but does not replace it with an online HTML fallback', async () => {
    const path = '/content/v2/categories/saved.json';
    const sw = loadWorker({
      fetcher: vi.fn().mockResolvedValue(blob('<html>', 'text/html')),
      cached: { [pack + ':' + path]: Response.json({ saved: true }) },
    });
    expect(await (await sw.request(path)).received?.json()).toEqual({ saved: true });
    expect(sw.put).not.toHaveBeenCalled();
  });

  it('never serves or stores private API or explicit pack fetches', async () => {
    const sw = loadWorker({ cached: { [pack + ':/api/private']: Response.json({ fixture: 'not served' }) } });
    expect((await sw.request('/api/private')).received).toBeUndefined();
    expect((await sw.request('/version.json')).received).toBeUndefined();
    expect((await sw.request('/content/v2/index.json', { headers: { 'X-KV-Pack': '1' } })).received).toBeUndefined();
    expect(sw.put).not.toHaveBeenCalled();
    expect(sw.fetcher).not.toHaveBeenCalled();
  });
});
