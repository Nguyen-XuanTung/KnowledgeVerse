import { useEffect, useState } from 'react';
import type { LessonProgress } from '../../domain/schemas/index.ts';
import { ensureDefaultLocalState, kvDb } from '../../infrastructure/db.ts';

const PATIENCE_MS = 1200;

/**
 * This device's reading history. `settled` turns true once it is known, unavailable or slow:
 * blocked or busy storage must never hide a page that can be read without it.
 */
export function useReadingProgress(): { progress: LessonProgress[]; settled: boolean } {
  const [progress, setProgress] = useState<LessonProgress[]>([]);
  const [settled, setSettled] = useState(false);

  useEffect(() => {
    let active = true;
    const settle = () => { if (active) setSettled(true); };
    const timer = setTimeout(settle, PATIENCE_MS);
    void ensureDefaultLocalState()
      .then(() => kvDb.progress.toArray())
      .then((rows) => { if (active) setProgress(rows); })
      .catch(() => { /* Reading works without a history. */ })
      .finally(settle);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, []);

  return { progress, settled };
}
