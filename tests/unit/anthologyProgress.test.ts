import { expect, it } from 'vitest';
import { anthologyProgress } from '../../src/domain/reading/anthologyProgress.ts';
import { markContentAsRead, recordReadingSessionProgress } from '../../src/domain/reading/readingStateEngine.ts';

const ids = ['st-106', 'st-107', 'st-110', 'st-109'];
const started = (contentId: string, nowIso: string) =>
  recordReadingSessionProgress(undefined, { contentId, nowIso, layer: 'explore', scrollRatio: 0.4 });

it('resumes the most recently opened unfinished chapter, not the first gap or the latest bookmark edit', () => {
  const rows = [
    { ...started('st-107', '2026-12-02'), updatedAt: '2026-12-07' },
    started('st-109', '2026-12-05'),
    markContentAsRead(undefined, { contentId: 'st-110', nowIso: '2026-12-06' }),
    started('st-999', '2026-12-08'),
  ];
  expect(anthologyProgress(ids, new Map(rows.map((row) => [row.lessonId, row]))))
    .toEqual({ completed: 1, chapterIndex: 3, resume: true });
});

it('keeps editorial order for a new book, a gap, and a completed book', () => {
  const rows = ids.map((contentId) => markContentAsRead(undefined, { contentId }));
  const progress = new Map(rows.map((row) => [row.lessonId, row]));
  expect(anthologyProgress(ids, progress)).toEqual({ completed: 4, chapterIndex: 0, resume: false });
  progress.delete('st-110');
  expect(anthologyProgress(ids, progress)).toEqual({ completed: 3, chapterIndex: 2, resume: false });
  expect(anthologyProgress(ids, new Map())).toEqual({ completed: 0, chapterIndex: 0, resume: false });
});
