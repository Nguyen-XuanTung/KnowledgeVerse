import Dexie, { liveQuery } from 'dexie';
import { useEffect, useState } from 'react';
import type { LessonProgress } from '../../domain/schemas/index.ts';
import { contentClient, type V2IndexBundle } from '../../infrastructure/contentClient.ts';
import { kvDb } from '../../infrastructure/db.ts';

export function useAnthologyIndex() {
  const [index, setIndex] = useState<V2IndexBundle>();
  // With no IndexedDB, liveQuery never emits an initial value or an error.
  const [progress, setProgress] = useState<Map<string, LessonProgress> | undefined>(
    () => Dexie.dependencies.indexedDB ? undefined : new Map(),
  );
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let active = true;
    void contentClient.getV2Index().then((data) => {
      if (active) setIndex(data);
    }).catch(() => {
      if (active) setFailed(true);
    });
    return () => { active = false; };
  }, [attempt]);

  useEffect(() => {
    if (!index || !Dexie.dependencies.indexedDB) return;
    const ids = [...new Set(index.anthologies.flatMap((book) => book.storyIds))];
    const subscription = liveQuery(() => kvDb.progress.bulkGet(ids).catch(() => [])).subscribe({
      next(rows) {
        const next = new Map<string, LessonProgress>();
        for (const row of rows) if (row) next.set(row.lessonId, row);
        setProgress(next);
      },
    });
    return () => subscription.unsubscribe();
  }, [index]);

  return {
    index,
    progress,
    failed,
    retry() {
      setFailed(false);
      setAttempt((n) => n + 1);
    },
  };
}
