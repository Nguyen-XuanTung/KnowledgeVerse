import { afterEach, describe, expect, it, vi } from 'vitest';

afterEach(() => {
  vi.unstubAllGlobals();
  vi.resetModules();
});

describe('content downloads', () => {
  it('retries a failed connection instead of keeping the failed promise', async () => {
    const fetcher = vi.fn().mockRejectedValueOnce(new TypeError('Offline')).mockResolvedValueOnce(Response.json([]));
    vi.stubGlobal('fetch', fetcher);
    const { contentClient } = await import('../../src/infrastructure/contentClient.ts');
    await expect(contentClient.getMyths()).rejects.toThrow('Offline');
    await expect(contentClient.getMyths()).resolves.toEqual([]);
    expect(fetcher).toHaveBeenCalledTimes(2);
  });

  it('retries invalid JSON and shares a successful in-flight request', async () => {
    const fetcher = vi.fn().mockResolvedValueOnce(new Response('<html>')).mockResolvedValueOnce(Response.json([]));
    vi.stubGlobal('fetch', fetcher);
    const { contentClient } = await import('../../src/infrastructure/contentClient.ts');
    await expect(contentClient.getTimelines()).rejects.toBeInstanceOf(SyntaxError);
    const first = contentClient.getTimelines();
    expect(contentClient.getTimelines()).toBe(first);
    await expect(first).resolves.toEqual([]);
    expect(fetcher).toHaveBeenCalledTimes(2);
  });
});
