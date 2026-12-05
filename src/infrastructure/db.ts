import Dexie, { type Table } from 'dexie';
import {
  UserBackupBundleSchema,
  type LessonProgress,
  type SrsCardState,
  type UserBackupBundle,
  type UserCollection,
  type UserNote,
  type UserPreferences,
} from '../domain/schemas/index.ts';
import { parseBoundedJson } from '../domain/security/safeJson.ts';

export interface BookmarkEntry {
  id: string;
  kind: 'lesson' | 'what_if' | 'video' | 'question' | 'myth' | 'big_question';
  updatedAt: string;
}

export interface VideoStateEntry {
  videoId: string;
  watchLater: boolean;
  watched: boolean;
  updatedAt: string;
}

export interface OfflinePackEntry {
  packId: string;
  title: string;
  kind: 'lesson' | 'path' | 'collection' | 'domain';
  urls: string[];
  bytesEstimate: number;
  downloadedAt: string;
}

export interface QuizAttemptEntry {
  id: string;
  questionId: string;
  lessonId: string;
  isCorrect: boolean;
  skillTested: string;
  answeredAt: string;
}

export const DEFAULT_PREFERENCES: UserPreferences = {
  theme: 'system',
  fontSize: 'md',
  srsEnabled: true,
  dailyMinutes: 15,
  preferredDomainIds: [],
  mutedTopicIds: [],
  boostedTopicIds: [],
  autoMarkRead: false,
  readerSurface: 'default',
  readerWidth: 'standard',
  hideReadingStats: false,
  updatedAt: '2026-12-04T00:00:00.000Z',
};

export const DEFAULT_COLLECTION_TITLES: Array<{ id: string; title: string }> = [
  { id: 'col-weird', title: 'Những điều kỳ lạ' },
  { id: 'col-science-life', title: 'Khoa học trong đời sống' },
  { id: 'col-money', title: 'Kiến thức về tiền' },
  { id: 'col-history', title: 'Lịch sử muốn tìm hiểu' },
  { id: 'col-tech', title: 'Công nghệ' },
  { id: 'col-reread', title: 'Những bài cần đọc lại' },
  { id: 'col-videos', title: 'Video muốn xem' },
  { id: 'col-formulas', title: 'Công thức thú vị' },
];

export const SYNC_DIRTY_KEY = 'kv_sync_dirty';
let dirtyTrackingSuppressed = false;

export function setSyncDirtySuppressed(suppressed: boolean): void {
  dirtyTrackingSuppressed = suppressed;
}

export function markSyncDirty(): void {
  if (dirtyTrackingSuppressed || typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(SYNC_DIRTY_KEY, '1');
  } catch {
    // Ignore storage quota errors in restricted browsing modes
  }
}

export function clearSyncDirty(): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(SYNC_DIRTY_KEY);
  } catch {
    // Ignore storage access errors
  }
}

export function isSyncDirty(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return window.localStorage.getItem(SYNC_DIRTY_KEY) === '1';
  } catch {
    return false;
  }
}

class KnowledgeVerseDatabase extends Dexie {
  progress!: Table<LessonProgress, string>;
  srsCards!: Table<SrsCardState, string>;
  notes!: Table<UserNote, string>;
  collections!: Table<UserCollection, string>;
  bookmarks!: Table<BookmarkEntry, string>;
  videoStates!: Table<VideoStateEntry, string>;
  preferences!: Table<UserPreferences & { key: string }, string>;
  offlinePacks!: Table<OfflinePackEntry, string>;
  quizAttempts!: Table<QuizAttemptEntry, string>;

  constructor() {
    super('knowledgeverse_local_v1');
    this.version(1).stores({
      progress: 'lessonId, stage, readCompleted, updatedAt',
      srsCards: 'questionId, lessonId, conceptId, nextReviewAt',
      notes: 'id, lessonId, updatedAt',
      collections: 'id, updatedAt',
      bookmarks: 'id, kind, updatedAt',
      videoStates: 'videoId, watchLater, watched, updatedAt',
      preferences: 'key',
      offlinePacks: 'packId, kind, downloadedAt',
      quizAttempts: 'id, questionId, lessonId, answeredAt',
    });

    const syncedTables = [
      this.progress,
      this.srsCards,
      this.notes,
      this.collections,
      this.bookmarks,
      this.videoStates,
      this.preferences,
    ];
    for (const table of syncedTables) {
      table.hook('creating', () => {
        markSyncDirty();
      });
      table.hook('updating', () => {
        markSyncDirty();
      });
      table.hook('deleting', () => {
        markSyncDirty();
      });
    }
  }
}

export const kvDb = new KnowledgeVerseDatabase();

export async function ensureDefaultLocalState(): Promise<void> {
  const existingPref = await kvDb.preferences.get('user');
  if (!existingPref) {
    await kvDb.preferences.put({ key: 'user', ...DEFAULT_PREFERENCES });
  }
  const existingCols = await kvDb.collections.count();
  if (existingCols === 0) {
    const now = new Date().toISOString();
    await kvDb.collections.bulkPut(
      DEFAULT_COLLECTION_TITLES.map((c) => ({
        id: c.id,
        title: c.title,
        isDefault: true,
        lessonIds: [],
        videoIds: [],
        questionIds: [],
        updatedAt: now,
      })),
    );
  }
}

export async function getUserPreferences(): Promise<UserPreferences> {
  await ensureDefaultLocalState();
  const row = await kvDb.preferences.get('user');
  if (!row) return DEFAULT_PREFERENCES;
  const { key: _k, ...prefs } = row;
  void _k;
  return { ...DEFAULT_PREFERENCES, ...prefs };
}

export async function saveUserPreferences(patch: Partial<UserPreferences>): Promise<UserPreferences> {
  const cur = await getUserPreferences();
  const next: UserPreferences = {
    ...cur,
    ...patch,
    updatedAt: new Date().toISOString(),
  };
  await kvDb.preferences.put({ key: 'user', ...next });
  return next;
}

export async function exportUserBackup(): Promise<UserBackupBundle> {
  await ensureDefaultLocalState();
  const [preferences, progress, srsCards, notes, collections, bookmarks, videoStates] = await Promise.all([
    getUserPreferences(),
    kvDb.progress.toArray(),
    kvDb.srsCards.toArray(),
    kvDb.notes.toArray(),
    kvDb.collections.toArray(),
    kvDb.bookmarks.toArray(),
    kvDb.videoStates.toArray(),
  ]);

  return {
    backupVersion: '1.0.0',
    exportedAt: new Date().toISOString(),
    preferences,
    progress,
    srsCards,
    notes,
    collections,
    bookmarks,
    watchLaterVideoIds: videoStates.filter((v) => v.watchLater).map((v) => v.videoId),
    watchedVideoIds: videoStates.filter((v) => v.watched).map((v) => v.videoId),
  };
}

export const MAX_BACKUP_BYTES = 5 * 1024 * 1024;

export async function importUserBackup(rawJson: string): Promise<{ importedItems: number }> {
  const parsedJson = parseBoundedJson(rawJson, {
    maxBytes: MAX_BACKUP_BYTES,
    maxDepth: 10,
    maxKeys: 250_000,
    maxArrayLength: 30_000,
  });
  const bundle = UserBackupBundleSchema.parse(parsedJson);

  await kvDb.transaction(
    'rw',
    [kvDb.preferences, kvDb.progress, kvDb.srsCards, kvDb.notes, kvDb.collections, kvDb.bookmarks, kvDb.videoStates],
    async () => {
      await kvDb.preferences.put({ key: 'user', ...bundle.preferences });
      if (bundle.progress.length) await kvDb.progress.bulkPut(bundle.progress);
      if (bundle.srsCards.length) await kvDb.srsCards.bulkPut(bundle.srsCards);
      if (bundle.notes.length) await kvDb.notes.bulkPut(bundle.notes);
      if (bundle.collections.length) await kvDb.collections.bulkPut(bundle.collections);
      if (bundle.bookmarks.length) await kvDb.bookmarks.bulkPut(bundle.bookmarks);

      const now = new Date().toISOString();
      const videoMap = new Map<string, VideoStateEntry>();
      for (const vid of bundle.watchLaterVideoIds) {
        videoMap.set(vid, { videoId: vid, watchLater: true, watched: false, updatedAt: now });
      }
      for (const vid of bundle.watchedVideoIds) {
        const prev = videoMap.get(vid);
        videoMap.set(vid, {
          videoId: vid,
          watchLater: prev?.watchLater ?? false,
          watched: true,
          updatedAt: now,
        });
      }
      if (videoMap.size > 0) await kvDb.videoStates.bulkPut(Array.from(videoMap.values()));
    },
  );

  return {
    importedItems:
      bundle.progress.length +
      bundle.srsCards.length +
      bundle.notes.length +
      bundle.collections.length +
      bundle.bookmarks.length,
  };
}

export async function clearPersonalizationHistory(): Promise<void> {
  await kvDb.transaction('rw', [kvDb.progress, kvDb.quizAttempts, kvDb.preferences], async () => {
    await kvDb.progress.clear();
    await kvDb.quizAttempts.clear();
    await saveUserPreferences({
      preferredDomainIds: [],
      mutedTopicIds: [],
      boostedTopicIds: [],
    });
  });
}
