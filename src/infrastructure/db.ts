import Dexie, { type Table } from 'dexie';
import { mergeSyncRecords, type SyncRecord } from '../domain/sync/syncEngine.ts';
import {
  UserBackupBundleSchema,
  type AudioStateEntry,
  type LessonProgress,
  type SrsCardState,
  type UserBackupBundle,
  type UserCollection,
  type UserNote,
  type UserPreferences,
} from '../domain/schemas/index.ts';
import { parseBoundedJson } from '../domain/security/safeJson.ts';
import type { SyncMutation, SyncVersion } from '../domain/sync/syncProtocol.ts';
import { ignoreCurrentSyncTransaction, installSyncJournal, type LocalChange } from './syncJournal.ts';

export interface BookmarkEntry {
  id: string;
  kind: 'story' | 'anthology' | 'lesson' | 'what_if' | 'video' | 'question' | 'myth' | 'big_question';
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
  kind: 'story' | 'anthology' | 'lesson' | 'path' | 'collection' | 'domain';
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
  srsEnabled: false,
  dailyMinutes: 15,
  preferredDomainIds: [],
  mutedTopicIds: [],
  boostedTopicIds: [],
  autoMarkRead: false,
  readerSurface: 'default',
  readerWidth: 'standard',
  readerFontFamily: 'editorial_serif',
  readerLineHeight: 'comfortable',
  audioRate: 1.0,
  zenMode: false,
  randomFilterMode: 'any',
  allowRevisitRead: false,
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

const LEGACY_DATABASE_NAME = 'knowledgeverse_local_v1';
const DATA_STORES = {
  progress: 'lessonId, stage, readCompleted, updatedAt',
  srsCards: 'questionId, lessonId, conceptId, nextReviewAt',
  notes: 'id, lessonId, updatedAt',
  collections: 'id, updatedAt',
  bookmarks: 'id, kind, updatedAt',
  videoStates: 'videoId, watchLater, watched, updatedAt',
  preferences: 'key',
  offlinePacks: 'packId, kind, downloadedAt',
  quizAttempts: 'id, questionId, lessonId, answeredAt',
  audioStates: 'storyId, updatedAt',
};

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
  audioStates!: Table<AudioStateEntry, string>;

  profileMeta!: Table<{ key: string }, string>;
  syncChanges!: Table<LocalChange, string>;
  syncOutbox!: Table<SyncMutation, string>;
  syncVersions!: Table<{ itemKey: string; revision: number }, string>;
  syncConflicts!: Table<{ mutationId: string; local: SyncMutation; remote: SyncVersion }, string>;

  constructor(name: string, readonly accountId?: string) {
    super(name);
    this.version(2).stores(DATA_STORES);
    if (name !== LEGACY_DATABASE_NAME) {
      this.version(3).stores({
        ...DATA_STORES,
        profileMeta: 'key',
        syncChanges: 'itemKey',
        syncOutbox: 'itemKey',
        syncVersions: 'itemKey',
        syncConflicts: 'mutationId',
      });
    }
    if (accountId) installSyncJournal(this);
  }
}

// Chosen before any reader is mounted; subsequent profile switches reload the
// document rather than letting an async callback write into a different user's DB.
export let kvDb = new KnowledgeVerseDatabase('knowledgeverse_guest_v3');

export async function selectAccountDatabase(userId: string): Promise<void> {
  const target = new KnowledgeVerseDatabase(`knowledgeverse_account_v3_${userId}`, userId);
  if (!await target.profileMeta.get('legacy-checked')) {
    if (await Dexie.exists(LEGACY_DATABASE_NAME)) {
      // Dynamic schema access is read-only here: never upgrade the old database
      // or guess an owner for historical account data without an ownership marker.
      const legacy = new Dexie(LEGACY_DATABASE_NAME);
      try {
        await legacy.open();
        const legacyPrefs = legacy.table<(UserPreferences & { key: string }) | { key: string; userId: string }, string>('preferences');
        const owner = await legacyPrefs.get('cloud-owner');
        if (owner && 'userId' in owner && owner.userId === userId) {
          const oldNames = legacy.tables.map(table => table.name);
          const names = Object.keys(DATA_STORES).filter(name => oldNames.includes(name));
          const snapshot = await legacy.transaction('r', names, () => Promise.all(names.map(async name => {
            const rows = name === 'preferences' ? [await legacyPrefs.get('user')].filter(Boolean)
              : await legacy.table(name).toArray();
            return { name, rows };
          })));
          await target.transaction('rw', [...names, 'profileMeta'], async () => {
            if (await target.profileMeta.get('legacy-checked')) return;
            for (const { name, rows } of snapshot) await target.table(name).bulkPut(rows);
            await target.profileMeta.put({ key: 'legacy-checked' });
          });
        }
      } finally {
        legacy.close();
      }
    }
    await target.profileMeta.put({ key: 'legacy-checked' });
  }
  kvDb = target;
}

export async function hasUnassignedLegacyData(): Promise<boolean> {
  if (!await Dexie.exists(LEGACY_DATABASE_NAME)) return false;
  const old = new Dexie(LEGACY_DATABASE_NAME);
  try {
    await old.open();
    return !await old.table('preferences').get('cloud-owner');
  } finally {
    old.close();
  }
}

export async function requestPersistentStorage(): Promise<{ supported: boolean; persisted: boolean }> {
  if (typeof navigator === 'undefined' || !navigator.storage?.persisted) {
    return { supported: false, persisted: false };
  }
  try {
    const already = await navigator.storage.persisted();
    if (already) return { supported: true, persisted: true };
    if (typeof navigator.storage.persist === 'function') {
      const granted = await navigator.storage.persist();
      return { supported: true, persisted: granted };
    }
    return { supported: true, persisted: false };
  } catch {
    return { supported: false, persisted: false };
  }
}

export async function ensureDefaultLocalState(): Promise<void> {
  await kvDb.transaction('rw', [kvDb.profileMeta, kvDb.preferences, kvDb.collections], async () => {
    if (await kvDb.profileMeta.get('initialized')) return;
    ignoreCurrentSyncTransaction();
    if (!await kvDb.preferences.get('user')) {
      await kvDb.preferences.put({ key: 'user', ...DEFAULT_PREFERENCES });
    }
    if (!await kvDb.collections.count()) {
      const now = new Date().toISOString();
      await kvDb.collections.bulkPut(DEFAULT_COLLECTION_TITLES.map(({ id, title }) => ({
        id, title, isDefault: true, lessonIds: [], videoIds: [], questionIds: [], updatedAt: now,
      })));
    }
    await kvDb.profileMeta.put({ key: 'initialized' });
  });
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
  await ensureDefaultLocalState();
  return kvDb.transaction('rw', kvDb.preferences, async () => {
    const current = await kvDb.preferences.get('user');
    const { key: _key, ...next } = {
      ...DEFAULT_PREFERENCES, ...current, ...patch, updatedAt: new Date().toISOString(),
    };
    void _key;
    await kvDb.preferences.put({ key: 'user', ...next });
    return next;
  });
}

export async function exportUserBackup(): Promise<UserBackupBundle> {
  await ensureDefaultLocalState();
  const [preferences, progress, srsCards, notes, collections, bookmarks, videoStates, quizAttempts, audioStates] =
    await Promise.all([
      getUserPreferences(),
      kvDb.progress.toArray(),
      kvDb.srsCards.toArray(),
      kvDb.notes.toArray(),
      kvDb.collections.toArray(),
      kvDb.bookmarks.toArray(),
      kvDb.videoStates.toArray(),
      kvDb.quizAttempts.toArray(),
      kvDb.audioStates.toArray().catch(() => []),
    ]);

  return {
    backupVersion: '1.1.0',
    exportedAt: new Date().toISOString(),
    preferences,
    progress,
    srsCards,
    notes,
    collections,
    bookmarks,
    watchLaterVideoIds: videoStates.filter((v) => v.watchLater).map((v) => v.videoId),
    watchedVideoIds: videoStates.filter((v) => v.watched).map((v) => v.videoId),
    quizAttempts,
    audioStates,
  };
}

export const MAX_BACKUP_BYTES = 5 * 1024 * 1024;
export const SYNC_CONSENT_KEY = 'cloud-consent-v2';

export function profileSyncLockName(accountId: string): string {
  return `knowledgeverse:sync:${accountId}`;
}

export function mergeBackupData(
  current: {
    preferences: UserPreferences;
    progress: LessonProgress[];
    srsCards: SrsCardState[];
    notes: UserNote[];
    collections: UserCollection[];
    bookmarks: BookmarkEntry[];
    videoStates: VideoStateEntry[];
    quizAttempts: QuizAttemptEntry[];
    audioStates?: AudioStateEntry[];
  },
  incoming: UserBackupBundle,
): {
  preferences: UserPreferences;
  progress: LessonProgress[];
  srsCards: SrsCardState[];
  notes: UserNote[];
  collections: UserCollection[];
  bookmarks: BookmarkEntry[];
  videoStates: VideoStateEntry[];
  quizAttempts: QuizAttemptEntry[];
  audioStates: AudioStateEntry[];
} {
  // 1. Merge progress & notes via conflict-safe mergeSyncRecords (respecting manualStatusAt & dual note edits)
  const localProgRecs: SyncRecord[] = current.progress.map((p) => ({
    itemKey: `prog:${p.lessonId}`,
    itemType: 'progress',
    payloadJson: JSON.stringify(p),
    updatedAt: p.updatedAt,
    deleted: false,
  }));
  const incomingProgRecs: SyncRecord[] = incoming.progress.map((p) => ({
    itemKey: `prog:${p.lessonId}`,
    itemType: 'progress',
    payloadJson: JSON.stringify(p),
    updatedAt: p.updatedAt,
    deleted: false,
  }));
  const mergedProgress = mergeSyncRecords(localProgRecs, incomingProgRecs).map(
    (r) => JSON.parse(r.payloadJson) as LessonProgress,
  );

  const localNoteRecs: SyncRecord[] = current.notes.map((n) => ({
    itemKey: `note:${n.id}`,
    itemType: 'note',
    payloadJson: JSON.stringify(n),
    updatedAt: n.updatedAt,
    deleted: false,
  }));
  const incomingNoteRecs: SyncRecord[] = incoming.notes.map((n) => ({
    itemKey: `note:${n.id}`,
    itemType: 'note',
    payloadJson: JSON.stringify(n),
    updatedAt: n.updatedAt,
    deleted: false,
  }));
  const mergedNotes = mergeSyncRecords(localNoteRecs, incomingNoteRecs).map(
    (r) => JSON.parse(r.payloadJson) as UserNote,
  );

  // 2. Merge collections by id with union of item arrays
  const colMap = new Map<string, UserCollection>(current.collections.map((c) => [c.id, c]));
  for (const col of incoming.collections) {
    const prev = colMap.get(col.id);
    if (!prev) {
      colMap.set(col.id, col);
    } else {
      colMap.set(col.id, {
        ...prev,
        title: col.updatedAt > prev.updatedAt ? col.title : prev.title,
        lessonIds: Array.from(new Set([...prev.lessonIds, ...col.lessonIds])),
        videoIds: Array.from(new Set([...prev.videoIds, ...col.videoIds])),
        questionIds: Array.from(new Set([...prev.questionIds, ...col.questionIds])),
        updatedAt: col.updatedAt > prev.updatedAt ? col.updatedAt : prev.updatedAt,
      });
    }
  }

  // 3. Merge bookmarks, SRS cards, video states, and quiz attempts without dropping existing items
  const bmMap = new Map<string, BookmarkEntry>(current.bookmarks.map((b) => [b.id, b]));
  for (const b of incoming.bookmarks) {
    const prev = bmMap.get(b.id);
    if (!prev || b.updatedAt >= prev.updatedAt) bmMap.set(b.id, b);
  }

  const srsMap = new Map<string, SrsCardState>(current.srsCards.map((s) => [s.questionId, s]));
  for (const s of incoming.srsCards) {
    const prev = srsMap.get(s.questionId);
    if (!prev || s.lastReviewedAt >= prev.lastReviewedAt) srsMap.set(s.questionId, s);
  }

  const now = new Date().toISOString();
  const vsMap = new Map<string, VideoStateEntry>(current.videoStates.map((v) => [v.videoId, v]));
  for (const vid of incoming.watchLaterVideoIds) {
    const prev = vsMap.get(vid);
    vsMap.set(vid, { videoId: vid, watchLater: true, watched: prev?.watched ?? false, updatedAt: now });
  }
  for (const vid of incoming.watchedVideoIds) {
    const prev = vsMap.get(vid);
    vsMap.set(vid, { videoId: vid, watchLater: prev?.watchLater ?? false, watched: true, updatedAt: now });
  }

  const qaMap = new Map<string, QuizAttemptEntry>(current.quizAttempts.map((q) => [q.id, q]));
  for (const q of incoming.quizAttempts ?? []) {
    if (!qaMap.has(q.id)) qaMap.set(q.id, q);
  }

  const newerPref =
    Date.parse(incoming.preferences.updatedAt) > Date.parse(current.preferences.updatedAt)
      ? incoming.preferences
      : current.preferences;
  const mergedPreferences: UserPreferences = {
    ...DEFAULT_PREFERENCES,
    ...newerPref,
    preferredDomainIds: Array.from(
      new Set([...current.preferences.preferredDomainIds, ...incoming.preferences.preferredDomainIds]),
    ),
    mutedTopicIds: Array.from(
      new Set([...current.preferences.mutedTopicIds, ...incoming.preferences.mutedTopicIds]),
    ),
    boostedTopicIds: Array.from(
      new Set([...current.preferences.boostedTopicIds, ...incoming.preferences.boostedTopicIds]),
    ),
    updatedAt: now,
  };

  const audioMap = new Map<string, AudioStateEntry>((current.audioStates ?? []).map((a) => [a.storyId, a]));
  for (const a of incoming.audioStates ?? []) {
    const prev = audioMap.get(a.storyId);
    if (!prev || a.updatedAt >= prev.updatedAt) audioMap.set(a.storyId, a);
  }

  return {
    preferences: mergedPreferences,
    progress: mergedProgress,
    srsCards: Array.from(srsMap.values()),
    notes: mergedNotes,
    collections: Array.from(colMap.values()),
    bookmarks: Array.from(bmMap.values()),
    videoStates: Array.from(vsMap.values()),
    quizAttempts: Array.from(qaMap.values()),
    audioStates: Array.from(audioMap.values()),
  };
}

export function parseUserBackup(rawJson: string): UserBackupBundle {
  return UserBackupBundleSchema.parse(parseBoundedJson(rawJson, {
    maxBytes: MAX_BACKUP_BYTES,
    maxDepth: 10,
    maxKeys: 250_000,
    maxArrayLength: 30_000,
  }));
}

export async function importUserBackup(
  bundle: UserBackupBundle,
  mode: 'merge' | 'replace',
  assertDestination: () => void,
): Promise<{ importedItems: number; mode: 'merge' | 'replace' }> {
  assertDestination();
  const owner = kvDb.accountId;
  if (!owner) return restoreParsedBackup(bundle, mode, assertDestination);
  if (mode !== 'merge') throw new Error('Hồ sơ tài khoản chỉ hỗ trợ hợp nhất bản sao lưu.');
  if (!navigator.locks) throw new Error('Trình duyệt không hỗ trợ khôi phục an toàn vào tài khoản.');

  // Use the same lock as sync. A running upload cannot include any restored records.
  return navigator.locks.request(profileSyncLockName(owner), { ifAvailable: true }, lock => {
    if (!lock) throw new Error('Đang đồng bộ hồ sơ này. Hãy thử khôi phục lại khi đồng bộ xong.');
    return restoreParsedBackup(bundle, mode, assertDestination);
  });
}

async function restoreParsedBackup(
  bundle: UserBackupBundle,
  mode: 'merge' | 'replace',
  assertDestination: () => void,
) {
  assertDestination();
  await ensureDefaultLocalState();
  await kvDb.transaction(
    'rw',
    [
      kvDb.preferences,
      kvDb.progress,
      kvDb.srsCards,
      kvDb.notes,
      kvDb.collections,
      kvDb.bookmarks,
      kvDb.videoStates,
      kvDb.quizAttempts,
      kvDb.audioStates,
      kvDb.profileMeta,
    ],
    async () => {
      assertDestination();
      // Commit the pause and the restored data together (or neither on failure).
      if (kvDb.accountId) await kvDb.profileMeta.delete(SYNC_CONSENT_KEY);
      if (mode === 'replace') {
        await Promise.all([
          kvDb.progress.clear(),
          kvDb.srsCards.clear(),
          kvDb.notes.clear(),
          kvDb.collections.clear(),
          kvDb.bookmarks.clear(),
          kvDb.videoStates.clear(),
          kvDb.quizAttempts.clear(),
          kvDb.audioStates.clear(),
        ]);
        await kvDb.preferences.put({ key: 'user', ...DEFAULT_PREFERENCES, ...bundle.preferences });
        if (bundle.progress.length) await kvDb.progress.bulkPut(bundle.progress);
        if (bundle.srsCards.length) await kvDb.srsCards.bulkPut(bundle.srsCards);
        if (bundle.notes.length) await kvDb.notes.bulkPut(bundle.notes);
        if (bundle.collections.length) await kvDb.collections.bulkPut(bundle.collections);
        if (bundle.bookmarks.length) await kvDb.bookmarks.bulkPut(bundle.bookmarks);
        if (bundle.quizAttempts.length) await kvDb.quizAttempts.bulkPut(bundle.quizAttempts);
        if (bundle.audioStates?.length) await kvDb.audioStates.bulkPut(bundle.audioStates);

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
        assertDestination();
        return;
      }

      const [curPrefRow, curProg, curSrs, curNotes, curCols, curBms, curVs, curQa, curAudio] = await Promise.all([
        kvDb.preferences.get('user'),
        kvDb.progress.toArray(),
        kvDb.srsCards.toArray(),
        kvDb.notes.toArray(),
        kvDb.collections.toArray(),
        kvDb.bookmarks.toArray(),
        kvDb.videoStates.toArray(),
        kvDb.quizAttempts.toArray(),
        kvDb.audioStates.toArray(),
      ]);
      const curPref = curPrefRow
        ? (() => {
            const { key: _k, ...rest } = curPrefRow;
            void _k;
            return { ...DEFAULT_PREFERENCES, ...rest };
          })()
        : DEFAULT_PREFERENCES;

      const merged = mergeBackupData(
        {
          preferences: curPref,
          progress: curProg,
          srsCards: curSrs,
          notes: curNotes,
          collections: curCols,
          bookmarks: curBms,
          videoStates: curVs,
          quizAttempts: curQa,
          audioStates: curAudio,
        },
        bundle,
      );

      await kvDb.preferences.put({ key: 'user', ...merged.preferences });
      if (merged.progress.length) await kvDb.progress.bulkPut(merged.progress);
      if (merged.srsCards.length) await kvDb.srsCards.bulkPut(merged.srsCards);
      if (merged.notes.length) await kvDb.notes.bulkPut(merged.notes);
      if (merged.collections.length) await kvDb.collections.bulkPut(merged.collections);
      if (merged.bookmarks.length) await kvDb.bookmarks.bulkPut(merged.bookmarks);
      if (merged.videoStates.length) await kvDb.videoStates.bulkPut(merged.videoStates);
      if (merged.quizAttempts.length) await kvDb.quizAttempts.bulkPut(merged.quizAttempts);
      if (merged.audioStates.length) await kvDb.audioStates.bulkPut(merged.audioStates);
      assertDestination();
    },
  );

  return {
    importedItems:
      bundle.progress.length +
      bundle.srsCards.length +
      bundle.notes.length +
      bundle.collections.length +
      bundle.bookmarks.length +
      (bundle.quizAttempts?.length ?? 0),
    mode,
  };
}

export async function clearPersonalizationHistory(): Promise<void> {
  await kvDb.transaction('rw', [kvDb.progress, kvDb.quizAttempts, kvDb.preferences], async () => {
    await kvDb.progress.clear();
    await kvDb.quizAttempts.clear();
    const current = await kvDb.preferences.get('user');
    await kvDb.preferences.put({
      ...DEFAULT_PREFERENCES,
      ...current,
      key: 'user',
      preferredDomainIds: [],
      mutedTopicIds: [],
      boostedTopicIds: [],
      updatedAt: new Date().toISOString(),
    });
  });
}
