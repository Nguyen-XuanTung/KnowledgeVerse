import type { AnthologyV2, StoryV2 } from '../domain/schemas/index.ts';
import { contentClient } from './contentClient.ts';
import { kvDb, type OfflinePackEntry } from './db.ts';

export const OFFLINE_CACHE_NAME = 'kv-offline-packs-v1';

export async function downloadOfflinePack(params: {
  packId: string;
  title: string;
  kind: OfflinePackEntry['kind'];
  domainIds: string[];
  whatIfGroupIds?: string[];
  assetIds: string[];
}): Promise<OfflinePackEntry> {
  const registries = await contentClient.getRegistries();
  const assetById = new Map(registries.assets.map((a) => [a.assetId, a]));

  const urls = new Set<string>([
    '/content/taxonomy.json',
    '/content/lessons-index.json',
    '/content/registries.json',
    '/content/what-if/index.json',
  ]);
  for (const domId of params.domainIds) {
    urls.add(`/content/domains/${domId}.json`);
  }
  for (const grpId of params.whatIfGroupIds ?? []) {
    urls.add(`/content/what-if/groups/${grpId}.json`);
  }
  for (const aid of params.assetIds) {
    const asset = assetById.get(aid);
    if (asset?.localPath) urls.add(asset.localPath);
  }

  let bytesEstimate = 0;
  if ('caches' in window) {
    const cache = await caches.open(OFFLINE_CACHE_NAME);
    for (const url of urls) {
      try {
        const resp = await fetch(url);
        if (resp.ok) {
          const clone = resp.clone();
          const buf = await clone.arrayBuffer();
          bytesEstimate += buf.byteLength;
          await cache.put(url, resp);
        }
      } catch {
        // Skip unreachable individual file while keeping partial pack consistent
      }
    }
  }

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

async function cacheUrlsToOfflinePack(urls: Set<string>): Promise<number> {
  let bytesEstimate = 0;
  if ('caches' in window) {
    const cache = await caches.open(OFFLINE_CACHE_NAME);
    for (const url of urls) {
      try {
        const resp = await fetch(url);
        if (resp.ok) {
          const clone = resp.clone();
          const buf = await clone.arrayBuffer();
          bytesEstimate += buf.byteLength;
          await cache.put(url, resp);
        }
      } catch {
        // Keep partial offline cache resilient when individual assets fail
      }
    }
  }
  return bytesEstimate;
}

export async function downloadV2StoryOffline(story: StoryV2): Promise<OfflinePackEntry> {
  const registries = await contentClient.getRegistries();
  const assetById = new Map(registries.assets.map((a) => [a.assetId, a]));

  const urls = new Set<string>([
    '/content/v2/index.json',
    `/content/v2/categories/${story.categoryId}.json`,
    '/content/registries.json',
  ]);

  if (story.heroAssetId) {
    const hero = assetById.get(story.heroAssetId);
    if (hero?.localPath) urls.add(hero.localPath);
  }
  for (const block of story.blocks) {
    if (block.type === 'figure') {
      const fig = assetById.get(block.assetId);
      if (fig?.localPath) urls.add(fig.localPath);
    }
  }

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
  const registries = await contentClient.getRegistries();
  const assetById = new Map(registries.assets.map((a) => [a.assetId, a]));

  const urls = new Set<string>([
    '/content/v2/index.json',
    '/content/v2/anthologies.json',
    '/content/registries.json',
  ]);
  if (anthology.heroAssetId) {
    const cover = assetById.get(anthology.heroAssetId);
    if (cover?.localPath) urls.add(cover.localPath);
  }

  for (const story of stories) {
    urls.add(`/content/v2/categories/${story.categoryId}.json`);
    if (story.heroAssetId) {
      const hero = assetById.get(story.heroAssetId);
      if (hero?.localPath) urls.add(hero.localPath);
    }
    for (const block of story.blocks) {
      if (block.type === 'figure') {
        const fig = assetById.get(block.assetId);
        if (fig?.localPath) urls.add(fig.localPath);
      }
    }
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

export async function removeOfflinePack(packId: string): Promise<void> {
  const existing = await kvDb.offlinePacks.get(packId);
  await kvDb.offlinePacks.delete(packId);
  if (!existing || !('caches' in window)) return;

  const remaining = await kvDb.offlinePacks.toArray();
  const stillReferenced = new Set<string>();
  for (const p of remaining) {
    p.urls.forEach((u) => stillReferenced.add(u));
  }

  const cache = await caches.open(OFFLINE_CACHE_NAME);
  for (const url of existing.urls) {
    if (!stillReferenced.has(url)) {
      await cache.delete(url);
    }
  }
}

export async function clearAllOfflinePacks(): Promise<void> {
  await kvDb.offlinePacks.clear();
  if ('caches' in window) {
    await caches.delete(OFFLINE_CACHE_NAME);
  }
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
