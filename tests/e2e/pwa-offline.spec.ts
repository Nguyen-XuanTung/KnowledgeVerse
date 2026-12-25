import { createServer, request, type Server } from 'node:http';
import { expect, test, type Page } from '@playwright/test';

const story = '/story/chuyen-lan-xuong-day-vuc-mariana';
const oldBuild = '0'.repeat(20);
const packCache = 'kv-offline-packs-v1';

async function dropConnection(page: Page, state: { offline: boolean }): Promise<void> {
  state.offline = true;
  // The worker never intercepts version.json. Prove the origin became unreachable
  // without toggling a second, browser-driver-specific offline mode.
  const reachable = await page.evaluate(() =>
    fetch('/version.json?offline-probe=1', { cache: 'no-store' }).then(() => true, () => false));
  expect(reachable).toBe(false);
}

function ready(page: Page) {
  return page.waitForFunction(() => Boolean(navigator.serviceWorker.controller), undefined, { timeout: 25_000 });
}

function controllerBuild(page: Page) {
  return page.evaluate(() => new Promise<string | null>((resolve) => {
    const channel = new MessageChannel();
    const timer = setTimeout(() => resolve(null), 3000);
    channel.port1.onmessage = (event) => {
      clearTimeout(timer);
      channel.port1.close();
      resolve(event.data as string | null);
    };
    navigator.serviceWorker.controller?.postMessage({ type: 'KV_OFFLINE_SHELL' }, [channel.port2]);
  }));
}

async function withLocalRelease(
  baseURL: string | undefined,
  exercise: (origin: string, state: { offline: boolean; badPack: boolean; build: string | null }) => Promise<void>,
) {
  const upstream = new URL(baseURL ?? 'http://127.0.0.1:4173');
  if (upstream.protocol !== 'http:' || !['localhost', '127.0.0.1'].includes(upstream.hostname)) {
    throw new Error('PWA tests require an isolated loopback build.');
  }
  const generated = await fetch(new URL('/sw.js', upstream)).then((response) => response.text());
  const buildId = /const BUILD = \{"id":"([a-f0-9]{20})"/.exec(generated)?.[1];
  if (!buildId) throw new Error('Build the generated production service worker before running PWA E2E.');

  const state = { offline: false, badPack: false, build: null as string | null };
  const server = createServer((incoming, outgoing) => {
    if (state.offline) {
      incoming.socket.destroy();
      return;
    }
    const path = incoming.url ?? '/';
    if (path === '/pwa-fixture') {
      outgoing.setHeader('Content-Type', 'text/html');
      outgoing.end('<!doctype html><title>PWA test fixture</title>');
      return;
    }
    if (path === '/sw.js') {
      outgoing.setHeader('Content-Type', 'application/javascript');
      outgoing.setHeader('Cache-Control', 'no-store');
      outgoing.end(state.build ? generated.replace(`"id":"${buildId}"`, `"id":"${state.build}"`) : generated);
      return;
    }
    if (state.badPack && incoming.headers['x-kv-pack'] === '1' && path.startsWith('/content/v2/categories/')) {
      outgoing.setHeader('Content-Type', 'text/html');
      outgoing.end('<!doctype html><title>Unexpected app shell</title>');
      return;
    }
    const proxy = request({
      hostname: upstream.hostname,
      port: upstream.port,
      method: incoming.method,
      path,
      headers: { ...incoming.headers, host: upstream.host },
    }, (response) => {
      const headers = path.startsWith('/media/covers/')
        ? { ...response.headers, 'cache-control': 'no-store' } : response.headers;
      outgoing.writeHead(response.statusCode ?? 502, headers);
      response.pipe(outgoing);
    });
    proxy.on('error', () => outgoing.destroy());
    incoming.pipe(proxy);
  });
  await new Promise<Server>((resolve, reject) => {
    server.once('error', reject);
    server.listen(0, '127.0.0.1', () => resolve(server));
  });
  try {
    const address = server.address();
    if (!address || typeof address === 'string') throw new Error('No PWA fixture address.');
    return await exercise(`http://127.0.0.1:${address.port}`, state);
  } finally {
    server.closeAllConnections();
    await new Promise<void>((resolve, reject) => server.close((error) => error ? reject(error) : resolve()));
  }
}

test('cold-starts the installed shell and opens a verified story pack with images and fonts', async ({ page, context, baseURL }) => {
  await withLocalRelease(baseURL, async (origin, state) => {
    await page.goto(origin);
    await expect(page.getByRole('heading', { name: 'Mỗi ngày, hiểu thêm một chút về thế giới.' })).toBeVisible();
    await ready(page);
    expect(await controllerBuild(page)).toMatch(/^[a-f0-9]{20}$/);

    // The server itself drops all connections; a hidden worker fetch cannot pass the cold-start test.
    await dropConnection(page, state);
    await page.close();
    const cold = await context.newPage();
    await cold.goto(`${origin}/explore`);
    await expect(cold.locator('.category-tile')).toHaveCount(17);
    await cold.goto(origin + story);
    await expect(cold.getByText('Bài này chưa có trên thiết bị.', { exact: false })).toBeVisible();

    state.offline = false;
    await cold.getByRole('button', { name: 'Thử lại', exact: true }).click();
    await expect(cold.locator('.reader-prose')).toBeVisible();
    const onlineCover = cold.locator('.story-reader figure > div > img').first();
    await onlineCover.scrollIntoViewIfNeeded();
    await expect.poll(() => onlineCover.evaluate((image: HTMLImageElement) =>
      image.naturalWidth > 0 ? new URL(image.currentSrc).pathname : '',
    )).toMatch(/^\/media\/covers\/v3-trieste-1960-\d+-[a-f0-9]+\.webp$/);

    state.badPack = true;
    await cold.getByRole('button', { name: 'Lưu ngoại tuyến', exact: true }).click();
    await expect(cold.getByRole('status').filter({ hasText: 'Chưa lưu đủ tệp' })).toBeVisible();
    const saved = cold.getByRole('button', { name: 'Đã lưu ngoại tuyến', exact: true });
    await expect(saved).toHaveCount(0);
    state.badPack = false;
    await cold.getByRole('button', { name: 'Tải lại', exact: true }).click();
    await expect(saved).toBeVisible();

    const installed = await cold.evaluate(async (name) =>
      (await (await caches.open(name)).keys()).map((request) => new URL(request.url).pathname), packCache);
    expect(installed).toContain('/content/v2/index.json');
    expect(installed).toContain('/content/v2/categories/sinh-vat-ky-la.json');
    expect(installed.filter((path) => path.startsWith('/media/')).length).toBeGreaterThanOrEqual(8);
    expect(installed).toContain('/media/photos/v3-trieste-1960.jpg');
    expect(installed.some((path) => path.startsWith('/media/covers/v3-trieste-1960-'))).toBe(false);
    expect(installed.some((path) => path.startsWith('/api/'))).toBe(false);

    // Remove transient copies from this disposable test origin; the verified pack remains.
    await cold.evaluate(async () => {
      await caches.delete('kv-visited-public-v1');
      for (const key of (await caches.keys()).filter((name) => name.startsWith('kv-shell-'))) {
        const cache = await caches.open(key);
        for (const request of await cache.keys()) {
          if (new URL(request.url).pathname.startsWith('/media/covers/v3-trieste-1960-')) await cache.delete(request);
        }
      }
    });
    await dropConnection(cold, state);
    await cold.close();
    const reopened = await context.newPage();
    await reopened.goto(origin + story);
    await expect(reopened.locator('.reader-prose')).toBeVisible();
    await expect(reopened.getByRole('button', { name: 'Đã lưu ngoại tuyến', exact: true })).toBeVisible();
    const figure = reopened.locator('.story-reader figure > div > img').first();
    await figure.scrollIntoViewIfNeeded();
    await expect.poll(() => figure.evaluate((image: HTMLImageElement) =>
      image.naturalWidth > 0 ? new URL(image.currentSrc).pathname : '',
    )).toBe('/media/photos/v3-trieste-1960.jpg');
    await reopened.getByRole('button', { name: /^Phóng to hình:.*Trieste/i }).first().click();
    const viewer = reopened.getByRole('dialog');
    await expect(viewer.locator('img')).toHaveAttribute('src', '/media/photos/v3-trieste-1960.jpg');
    await viewer.getByRole('button', { name: 'Đóng xem ảnh' }).click();
    const fonts = await reopened.evaluate(async () =>
      (await document.fonts.load('400 18px "Be Vietnam Pro"', 'Đọc tiếng Việt')).map((font) => font.status));
    expect(fonts).toContain('loaded');

    const simulation = reopened.locator('.story-simulation');
    await simulation.scrollIntoViewIfNeeded();
    await expect(simulation.locator('svg[role="img"]')).toBeVisible();
  });
});

test('opens a downloaded 1.x lesson directly from a new offline tab', async ({ page, context, baseURL }) => {
  await withLocalRelease(baseURL, async (origin, state) => {
    const url = `${origin}/lesson/les-02-01`;
    await page.goto(url);
    await expect(page.getByRole('heading', { name: /bầu trời có màu xanh/i })).toBeVisible();
    await ready(page);
    await page.getByRole('button', { name: 'Lưu ngoại tuyến', exact: true }).click();
    await expect(page.getByRole('button', { name: 'Đã lưu ngoại tuyến', exact: true })).toBeVisible();
    const saved = await page.evaluate(async (cache) =>
      (await (await caches.open(cache)).keys()).map((request) => new URL(request.url).pathname), packCache);
    expect(saved).toContain('/content/domains/dom-02.json');
    expect(saved).not.toContain('/content/what-if/index.json');
    await page.evaluate(() => caches.delete('kv-visited-public-v1'));
    await dropConnection(page, state);
    await page.close();
    const reopened = await context.newPage();
    await reopened.goto(url);
    await expect(reopened.getByRole('heading', { name: /bầu trời có màu xanh/i })).toBeVisible();
    await expect(reopened.getByRole('button', { name: 'Đã lưu ngoại tuyến', exact: true })).toBeVisible();
  });
});

test('explains how to recover when the browser has evicted the installed shell', async ({ page, context, baseURL }) => {
  await withLocalRelease(baseURL, async (origin, state) => {
    await page.goto(origin);
    await ready(page);
    const id = await controllerBuild(page);
    expect(id).toMatch(/^[a-f0-9]{20}$/);
    expect(await page.evaluate((name) => caches.delete(name), `kv-shell-build-${id}`)).toBe(true);
    await dropConnection(page, state);
    await page.close();
    const reopened = await context.newPage();
    const response = await reopened.goto(origin + story);
    expect(response?.status()).toBe(503);
    await expect(reopened.getByRole('heading', { name: 'Chưa mở được KnowledgeVerse' })).toBeVisible();
    await expect(reopened.getByText('Kết nối mạng rồi mở lại ứng dụng.', { exact: false })).toBeVisible();
  });
});

test('waits for a real worker upgrade and retains a note, bookmark, packs and unrelated caches', async ({ page, baseURL }) => {
  await withLocalRelease(baseURL, async (origin, state) => {
    await page.goto(`${origin}/pwa-fixture`);
    await page.evaluate(async () => {
      for (const name of ['kv-shell-v3.0', 'other-app-cache', 'kv-shell-other-app']) {
        await (await caches.open(name)).put('/fixture', new Response('retain if not owned'));
      }
    });
    state.build = oldBuild;
    await page.goto(origin + story);
    await expect(page.locator('.reader-prose')).toBeVisible();
    await ready(page);
    expect(await controllerBuild(page)).toBe(oldBuild);
    await page.getByRole('button', { name: 'Lưu', exact: true }).click();
    const note = 'Ghi chú giữ nguyên qua nâng cấp service worker.';
    await page.getByRole('textbox', { name: 'Viết ghi chú cá nhân cho câu chuyện này' }).fill(note);
    await page.getByRole('button', { name: 'Lưu ghi chú' }).click();
    await expect(page.getByText(note, { exact: true })).toBeVisible();
    await page.getByRole('button', { name: 'Lưu ngoại tuyến', exact: true }).click();
    await expect(page.getByRole('button', { name: 'Đã lưu ngoại tuyến', exact: true })).toBeVisible();

    state.build = null;
    await page.evaluate(async () => (await navigator.serviceWorker.ready).update());
    await page.waitForFunction(async () => Boolean((await navigator.serviceWorker.ready).waiting));
    expect(await controllerBuild(page)).toBe(oldBuild);

    const reload = page.waitForEvent('domcontentloaded');
    await page.getByRole('button', { name: 'Cập nhật ngay' }).click();
    await reload;
    await expect(page.locator('.reader-prose')).toBeVisible();
    await ready(page);
    expect(await controllerBuild(page)).not.toBe(oldBuild);
    await expect(page.getByText(note, { exact: true })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Đã lưu', exact: true })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Đã lưu ngoại tuyến', exact: true })).toBeVisible();
    const keys = await page.evaluate(() => caches.keys());
    expect(keys).toEqual(expect.arrayContaining(['other-app-cache', 'kv-shell-other-app', packCache]));
    expect(keys).not.toContain('kv-shell-v3.0');
    expect(keys).toContain(`kv-shell-build-${oldBuild}`);
    expect(keys.filter((name) => /^kv-shell-build-[a-f0-9]{20}$/.test(name))).toHaveLength(2);
  });
});
