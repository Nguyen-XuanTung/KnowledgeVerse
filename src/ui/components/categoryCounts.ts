import { resolveReadingStatus } from '../../domain/reading/readingStateEngine.ts';
import type { LessonProgress } from '../../domain/schemas/index.ts';
import type { CategoryCount } from './CategoryShelf.tsx';

export function countByCategory(
  stories: readonly { id: string; categoryId: string }[],
  progressById: ReadonlyMap<string, LessonProgress>,
): Map<string, CategoryCount> {
  const counts = new Map<string, CategoryCount>();
  for (const story of stories) {
    const count = counts.get(story.categoryId) ?? { total: 0, read: 0 };
    count.total++;
    if (resolveReadingStatus(progressById.get(story.id)) === 'read') count.read++;
    counts.set(story.categoryId, count);
  }
  return counts;
}
