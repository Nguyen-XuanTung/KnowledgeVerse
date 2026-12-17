import { expect, it } from 'vitest';
import { computeReadingOverviewStats, markContentAsRead } from '../../src/domain/reading/readingStateEngine.ts';

it('counts current v3 stories in the library denominator without counting removed items as catalog reads', () => {
  const progress = ['st-001', 'st-removed'].map((contentId) => markContentAsRead(undefined, {
    contentId,
    nowIso: '2026-12-17T03:00:00.000Z',
  }));
  const result = computeReadingOverviewStats({
    progress,
    lessons: [{ id: 'les-01-01', domainId: 'dom-01' }],
    whatIfItems: [],
    stories: [{ id: 'st-001' }],
    nowIso: '2026-12-17T04:00:00.000Z',
  });
  expect(result.totalCatalogItems).toBe(2);
  expect(result.totalRead).toBe(1);
  expect(result.readLast7Days).toBe(2);
});
