import type { LessonProgress } from '../schemas/user.ts';
import { resolveReadingStatus } from './readingStateEngine.ts';

export function anthologyProgress(ids: readonly string[], progress: ReadonlyMap<string, LessonProgress>) {
  let completed = 0;
  let firstUnread = -1;
  let latest = -1;
  let latestTime = -Infinity;

  ids.forEach((id, index) => {
    const row = progress.get(id);
    const status = resolveReadingStatus(row);
    if (status === 'read') {
      completed++;
    } else if (row && status === 'in_progress') {
      const opened = Date.parse(row.lastOpenedAt ?? row.updatedAt);
      const time = Number.isFinite(opened) ? opened : -Infinity;
      if (latest < 0 || time > latestTime) {
        latest = index;
        latestTime = time;
      }
    } else if (firstUnread < 0) {
      firstUnread = index;
    }
  });

  return {
    completed,
    chapterIndex: latest >= 0 ? latest : Math.max(0, firstUnread),
    resume: latest >= 0,
  };
}
