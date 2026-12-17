import { afterEach, expect, it, vi } from 'vitest';

afterEach(() => {
  vi.unstubAllGlobals();
  vi.resetModules();
});

it('can initialize search after its first index downloads failed', async () => {
  const story = { id: 'st-test', kind: 'story', title: 'Vực Mariana', titleNorm: 'vuc mariana', domainId: 'dom-01', route: '/story/fixture', snippet: 'Đáy biển sâu', keywords: 'mariana dai duong' };
  const fetcher = vi.fn()
    .mockRejectedValueOnce(new TypeError('Offline'))
    .mockRejectedValueOnce(new TypeError('Offline'))
    .mockResolvedValueOnce(Response.json({ shards: ['/content/search/example.json'] }))
    .mockResolvedValueOnce(Response.json([story]));
  vi.stubGlobal('Worker', undefined);
  vi.stubGlobal('fetch', fetcher);
  const { searchClient } = await import('../../src/infrastructure/searchClient.ts');
  await expect(searchClient.search('mariana')).rejects.toThrow('Offline');
  const matches = await searchClient.search('mariana');
  expect(matches.map((result) => result.doc.id)).toContain(story.id);
  expect(fetcher).toHaveBeenCalledTimes(4);
});
