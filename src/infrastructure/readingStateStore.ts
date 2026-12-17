import {
  markContentAsRead,
  markContentAsUnread,
  recordReadingSessionProgress,
  toggleFavorite,
  toggleReadAgain,
  type ContentItemType,
  type ReadingLayer,
} from '../domain/reading/readingStateEngine.ts';
import type { LessonProgress } from '../domain/schemas/user.ts';
import { kvDb } from './db.ts';

function notifyReadingStateChanged(contentId: string): void {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('kv:reading-state-changed', { detail: { contentId } }));
  }
}

const pendingWrites = new Set<Promise<LessonProgress>>();

function updateProgress(contentId: string, derive: (previous?: LessonProgress) => LessonProgress): Promise<LessonProgress> {
  const db = kvDb;
  const write = db.transaction('rw', db.progress, async () => {
    const next = derive(await db.progress.get(contentId));
    await db.progress.put(next);
    return next;
  }).then((next) => {
    notifyReadingStateChanged(contentId);
    return next;
  });
  pendingWrites.add(write);
  const settled = () => pendingWrites.delete(write);
  void write.then(settled, settled);
  return write;
}

export async function waitForReadingProgressWrites(): Promise<void> {
  await Promise.all(pendingWrites);
}

export function saveReadingProgress(params: {
  contentId: string;
  contentType?: ContentItemType;
  layer: ReadingLayer;
  scrollRatio: number;
  deltaActiveSeconds?: number;
  contentRevision?: string;
  autoMarkRead?: boolean;
}): Promise<LessonProgress> {
  return updateProgress(params.contentId, (previous) => recordReadingSessionProgress(previous, params));
}

export function markReadManual(params: {
  contentId: string;
  contentType?: ContentItemType;
  layer?: ReadingLayer;
  contentRevision?: string;
}): Promise<LessonProgress> {
  return updateProgress(params.contentId, (previous) => markContentAsRead(previous, params));
}

export function markUnreadManual(params: {
  contentId: string;
  contentType?: ContentItemType;
}): Promise<LessonProgress> {
  return updateProgress(params.contentId, (previous) => markContentAsUnread(previous, params));
}

export function toggleContentReadAgain(contentId: string): Promise<LessonProgress> {
  return updateProgress(contentId, (previous) => toggleReadAgain(previous, contentId));
}

export function toggleContentFavorite(contentId: string): Promise<LessonProgress> {
  return updateProgress(contentId, (previous) => toggleFavorite(previous, contentId));
}
