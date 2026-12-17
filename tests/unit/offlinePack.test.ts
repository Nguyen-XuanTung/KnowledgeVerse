import { afterEach, describe, expect, it, vi } from 'vitest';

const { putPack, deletePack, clearPacks } = vi.hoisted(() => ({ putPack: vi.fn(), deletePack: vi.fn(), clearPacks: vi.fn() }));
vi.mock('../../src/infrastructure/db.ts', () => ({ kvDb: { offlinePacks: { put: putPack, delete: deletePack, clear: clearPacks } } }));
vi.mock('../../src/infrastructure/contentClient.ts', () => ({ contentClient: { getRegistries: async () => ({ assets: [] }) } }));

import { clearAllOfflinePacks, downloadOfflinePack, isOfflinePackAvailable, removeOfflinePack } from '../../src/infrastructure/offlineManager.ts';

const selection = { packId: 'lesson:example', title: 'Bài đọc', kind: 'lesson' as const, domainIds: ['domain'], assetIds: [] };
const mockCache = (match = vi.fn().mockResolvedValue(undefined), put = vi.fn().mockResolvedValue(undefined)) => {
  vi.stubGlobal('caches', { open: vi.fn().mockResolvedValue({ match, put }) });
  return put;
};

afterEach(() => {
  vi.unstubAllGlobals();
  vi.clearAllMocks();
});

describe('offline packs', () => {
  it('does not save a pack when one required shard returns the app shell', async () => {
    mockCache();
    vi.stubGlobal('fetch', vi.fn().mockImplementation(async (url: string) =>
      url === '/content/domains/domain.json' ? new Response('<html>', { headers: { 'Content-Type': 'text/html' } }) : Response.json({}),
    ));
    await expect(downloadOfflinePack(selection)).rejects.toThrow('Chưa lưu đủ tệp');
    expect(putPack).not.toHaveBeenCalled();
  });

  it('does not record a pack when a required JSON file is truncated', async () => {
    mockCache();
    vi.stubGlobal('fetch', vi.fn(async (url: string) =>
      url === '/content/domains/domain.json'
        ? new Response('{"lessons":', { headers: { 'Content-Type': 'application/json' } })
        : Response.json({}),
    ));
    await expect(downloadOfflinePack(selection)).rejects.toThrow('Chưa lưu đủ tệp');
    expect(putPack).not.toHaveBeenCalled();
  });

  it('can distinguish an evicted pack from an existing pack record', async () => {
    const match = vi.fn().mockResolvedValueOnce(Response.json({})).mockResolvedValueOnce(undefined);
    mockCache(match);
    await expect(isOfflinePackAvailable({
      packId: 'story:saved',
      title: 'Bài đã lưu',
      kind: 'story',
      urls: ['/content/v2/index.json', '/media/missing.jpg'],
      downloadedAt: '2026-12-17T00:00:00.000Z',
      bytesEstimate: 100,
    })).resolves.toBe(false);
    expect(putPack).not.toHaveBeenCalled();
  });

  it('does not save a pack on a cache write failure', async () => {
    mockCache(vi.fn(), vi.fn().mockRejectedValue(new Error('Quota exceeded')));
    vi.stubGlobal('fetch', vi.fn(async () => Response.json({})));
    await expect(downloadOfflinePack(selection)).rejects.toThrow('Quota exceeded');
    expect(putPack).not.toHaveBeenCalled();
  });

  it('does not evict shared public assets when one profile removes its pack records', async () => {
    const removeCache = vi.fn();
    const openCache = vi.fn();
    vi.stubGlobal('caches', { delete: removeCache, open: openCache });
    await removeOfflinePack('story:one');
    await clearAllOfflinePacks();
    expect(deletePack).toHaveBeenCalledWith('story:one');
    expect(clearPacks).toHaveBeenCalledOnce();
    expect(removeCache).not.toHaveBeenCalled();
    expect(openCache).not.toHaveBeenCalled();
  });

  it('can complete a pack from valid copies already in the offline cache', async () => {
    const write = mockCache(vi.fn(async () => Response.json({})));
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('Offline')));
    const pack = await downloadOfflinePack(selection);
    expect(pack.urls).toContain('/content/domains/domain.json');
    expect(write).not.toHaveBeenCalled();
    expect(putPack).toHaveBeenCalledOnce();
  });
});
