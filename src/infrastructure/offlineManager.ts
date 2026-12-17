import type { AnthologyV2, StoryV2 } from '../domain/schemas/index.ts';
import { contentClient } from './contentClient.ts';
import { kvDb, type OfflinePackEntry } from './db.ts';

export const OFFLINE_CACHE_NAME = 'kv-offline-packs-v1';

function validPackResponse(url: string, response: Response | undefined): response is Response {
  if (!response?.ok || response.status !== 200 || response.redirected) return false;
  const mime = response.headers.get('content-type')?.split(';')[0]?.trim().toLowerCase();
  return Boolean(url.startsWith('/content/') ? mime === 'application/json' : mime?.startsWith('image/'));
}

export async function isOfflinePackAvailable(pack: OfflinePackEntry | undefined): Promise<boolean> {
  if (!pack?.urls.length || typeof caches === 'undefined') return false;
  try {
    const cache = await caches.open(OFFLINE_CACHE_NAME);
    return (await Promise.all(pack.urls.map(async (url) => validPackResponse(url, await cache.match(url, { ignoreVary: true }))))).every(Boolean);
  } catch {
    return false;
  }
}

async function requireOfflineShell(): Promise<void> {
  if (typeof window === 'undefined') return;
  if (!('serviceWorker' in navigator)) throw new Error('Trình duyệt không hỗ trợ đọc ngoại tuyến.');
  const ready = await new Promise<boolean>((resolve) => {
    const channel = new MessageChannel();
    let settled = false;
    const finish = (value: boolean) => {
      settled = true;
      window.clearTimeout(timer);
      channel.port1.close();
      channel.port2.close();
      resolve(value);
    };
    const timer = window.setTimeout(() => finish(false), 15_000);
    channel.port1.onmessage = (event) => finish(typeof event.data === 'string');
    void navigator.serviceWorker.ready.then((reg) => {
      if (settled) return;
      if (!reg.active) finish(false);
      else reg.active.postMessage({ type: 'KV_OFFLINE_SHELL' }, [channel.port2]);
    }).catch(() => {
      if (!settled) finish(false);
    });
  });
  if (!ready) throw new Error('Ứng dụng chưa sẵn sàng để đọc ngoại tuyến. Hãy mở lại khi có mạng.');
}

function addImage(urls: Set<string>, assetPaths: Map<string, string>, assetId: string | undefined): void {
  if (!assetId) return;
  const image = assetPaths.get(assetId);
  if (!image?.startsWith('/media/')) throw new Error('Thiếu hình minh họa của bài viết.');
  urls.add(image);
}

function addStoryFiles(urls: Set<string>, assetPaths: Map<string, string>, story: StoryV2): void {
  urls.add(`/content/v2/categories/${story.categoryId}.json`);
  addImage(urls, assetPaths, story.heroAssetId);
  for (const block of story.blocks) {
    if (block.type === 'figure') addImage(urls, assetPaths, block.assetId);
  }
}

export async function downloadOfflinePack(params: {
  packId: string;
  title: string;
  kind: OfflinePackEntry['kind'];
  domainIds: string[];
  whatIfGroupIds?: string[];
  assetIds: string[];
}): Promise<OfflinePackEntry> {
  const registries = await contentClient.getRegistries();
  const assetPaths = new Map(registries.assets.map((a) => [a.assetId, a.localPath]));

  const urls = new Set<string>([
    '/content/taxonomy.json',
    '/content/lessons-index.json',
    '/content/registries.json',
  ]);
  if (params.whatIfGroupIds?.length) urls.add('/content/what-if/index.json');
  for (const domId of params.domainIds) {
    urls.add(`/content/domains/${domId}.json`);
  }
  for (const grpId of params.whatIfGroupIds ?? []) {
    urls.add(`/content/what-if/groups/${grpId}.json`);
  }
  for (const assetId of params.assetIds) addImage(urls, assetPaths, assetId);

  const bytesEstimate = await cacheUrlsToOfflinePack(urls);

  const entry: OfflinePackEntry = {
    packId: params.packId,
    title: params.title,
    kind: params.kind,
    urls: Array.from(urls),
    bytesEstimate,
    downloadedAt: new Date().toISOString(),
  };
  await kvDb.offlinePacks.put(entry);
  return entry;
}

async function packBytes(url: string, response: Response): Promise<number> {
  const bytes = await response.clone().arrayBuffer();
  if (bytes.byteLength === 0) throw new Error('Thiếu dữ liệu ngoại tuyến.');
  if (url.startsWith('/content/')) {
    const data: unknown = JSON.parse(new TextDecoder().decode(bytes));
    if (typeof data !== 'object' || data === null) throw new Error('Dữ liệu ngoại tuyến không hợp lệ.');
  }
  return bytes.byteLength;
}

async function cacheUrlsToOfflinePack(urls: Set<string>): Promise<number> {
  if (typeof caches === 'undefined') throw new Error('Trình duyệt không hỗ trợ lưu ngoại tuyến.');
  const cache = await caches.open(OFFLINE_CACHE_NAME);
  let bytesEstimate = 0;
  for (const url of urls) {
    if (!url.startsWith('/content/') && !url.startsWith('/media/')) throw new Error('Đường dẫn ngoại tuyến không hợp lệ.');
    let fresh: Response | undefined;
    let bytes: number | undefined;
    try {
      fresh = await fetch(url, { headers: { 'X-KV-Pack': '1' }, cache: 'no-store', credentials: 'omit', redirect: 'error' });
      if (validPackResponse(url, fresh)) bytes = await packBytes(url, fresh);
    } catch {
      // An interrupted or invalid download can only use a verified existing copy.
    }
    if (fresh && bytes !== undefined) {
      await cache.put(url, fresh);
      bytesEstimate += bytes;
    } else {
      const cached = await cache.match(url, { ignoreVary: true });
      if (!validPackResponse(url, cached)) throw new Error('Chưa lưu đủ tệp để đọc ngoại tuyến.');
      bytesEstimate += await packBytes(url, cached);
    }
  }
  // A complete pack still needs the app and its lazy route chunks on a cold start.
  await requireOfflineShell();
  return bytesEstimate;
}

export async function downloadV2StoryOffline(story: StoryV2): Promise<OfflinePackEntry> {
  const registries = await contentClient.getRegistries();
  const assetPaths = new Map(registries.assets.map((a) => [a.assetId, a.localPath]));
  const urls = new Set(['/content/v2/index.json', '/content/registries.json']);
  addStoryFiles(urls, assetPaths, story);

  const bytesEstimate = await cacheUrlsToOfflinePack(urls);
  const entry: OfflinePackEntry = {
    packId: `story:${story.id}`,
    title: story.title,
    kind: 'story',
    urls: Array.from(urls),
    bytesEstimate,
    downloadedAt: new Date().toISOString(),
  };
  await kvDb.offlinePacks.put(entry);
  return entry;
}

export async function downloadAnthologyOffline(
  anthology: AnthologyV2,
  stories: StoryV2[],
): Promise<OfflinePackEntry> {
  const byId = new Map(stories.map((story) => [story.id, story]));
  const registries = await contentClient.getRegistries();
  const assetPaths = new Map(registries.assets.map((a) => [a.assetId, a.localPath]));
  const urls = new Set(['/content/v2/index.json', '/content/v2/anthologies.json', '/content/registries.json']);
  addImage(urls, assetPaths, anthology.heroAssetId);
  for (const storyId of anthology.storyIds) {
    const story = byId.get(storyId);
    if (!story) throw new Error('Chưa tải đủ các chương trong tuyển tập.');
    addStoryFiles(urls, assetPaths, story);
  }

  const bytesEstimate = await cacheUrlsToOfflinePack(urls);
  const entry: OfflinePackEntry = {
    packId: `anthology:${anthology.id}`,
    title: anthology.title,
    kind: 'anthology',
    urls: Array.from(urls),
    bytesEstimate,
    downloadedAt: new Date().toISOString(),
  };
  await kvDb.offlinePacks.put(entry);
  return entry;
}

// The downloaded files are public and shared across profiles. Removing one profile's
// entries must not evict another profile's copies; the browser manages cache space.
export async function removeOfflinePack(packId: string): Promise<void> {
  await kvDb.offlinePacks.delete(packId);
}

export async function clearAllOfflinePacks(): Promise<void> {
  await kvDb.offlinePacks.clear();
}

export async function getStorageEstimateInfo(): Promise<{ usageBytes: number; quotaBytes: number }> {
  if ('storage' in navigator && typeof navigator.storage.estimate === 'function') {
    const est = await navigator.storage.estimate();
    return {
      usageBytes: est.usage ?? 0,
      quotaBytes: est.quota ?? 0,
    };
  }
  return { usageBytes: 0, quotaBytes: 0 };
}
