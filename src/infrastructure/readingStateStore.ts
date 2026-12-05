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

export async function saveReadingProgress(params: {
  contentId: string;
  contentType?: ContentItemType;
  layer: ReadingLayer;
  scrollRatio: number;
  deltaActiveSeconds?: number;
  contentRevision?: string;
  autoMarkRead?: boolean;
}): Promise<LessonProgress> {
  const prev = await kvDb.progress.get(params.contentId);
  const next = recordReadingSessionProgress(prev, params);
  await kvDb.progress.put(next);
  notifyReadingStateChanged(params.contentId);
  return next;
}

export async function markReadManual(params: {
  contentId: string;
  contentType?: ContentItemType;
  layer?: ReadingLayer;
  contentRevision?: string;
}): Promise<LessonProgress> {
  const prev = await kvDb.progress.get(params.contentId);
  const next = markContentAsRead(prev, params);
  await kvDb.progress.put(next);
  notifyReadingStateChanged(params.contentId);
  return next;
}

export async function markUnreadManual(params: {
  contentId: string;
  contentType?: ContentItemType;
}): Promise<LessonProgress> {
  const prev = await kvDb.progress.get(params.contentId);
  const next = markContentAsUnread(prev, params);
  await kvDb.progress.put(next);
  notifyReadingStateChanged(params.contentId);
  return next;
}

export async function toggleContentReadAgain(contentId: string): Promise<LessonProgress> {
  const prev = await kvDb.progress.get(contentId);
  const next = toggleReadAgain(prev, contentId);
  await kvDb.progress.put(next);
  notifyReadingStateChanged(contentId);
  return next;
}

export async function toggleContentFavorite(contentId: string): Promise<LessonProgress> {
  const prev = await kvDb.progress.get(contentId);
  const next = toggleFavorite(prev, contentId);
  await kvDb.progress.put(next);
  notifyReadingStateChanged(contentId);
  return next;
}
