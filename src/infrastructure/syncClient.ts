import {
  BookmarkEntrySchema,
  LessonProgressSchema,
  SrsCardStateSchema,
  UserCollectionSchema,
  UserNoteSchema,
  UserPreferencesSchema,
  VideoStateEntrySchema,
} from '../domain/schemas/user.ts';
import { parseBoundedJson } from '../domain/security/safeJson.ts';
import { mergeSyncRecords, type SyncRecord } from '../domain/sync/syncEngine.ts';
import { exportUserBackup, kvDb, saveUserPreferences } from './db.ts';

export interface CloudSessionState {
  cloudConfigured: boolean;
  authenticated: boolean;
  user?: { id: string; username: string; displayName: string };
  csrfToken?: string;
  message?: string;
}

export async function fetchCloudSession(): Promise<CloudSessionState> {
  const resp = await fetch('/api/v1/auth/session', { credentials: 'include' });
  if (!resp.ok) {
    return {
      cloudConfigured: false,
      authenticated: false,
      message: 'Không kết nối được máy chủ đồng bộ. Dữ liệu vẫn lưu cục bộ.',
    };
  }
  return (await resp.json()) as CloudSessionState;
}

export async function loginCloudAccount(
  mode: 'login' | 'register',
  username: string,
  password: string,
  displayName?: string,
): Promise<CloudSessionState> {
  const endpoint = mode === 'register' ? '/api/v1/auth/register' : '/api/v1/auth/login';
  const resp = await fetch(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    credentials: 'include',
    body: JSON.stringify({ username, password, displayName }),
  });
  const data = (await resp.json()) as {
    error?: string;
    user?: { id: string; username: string; displayName: string };
    csrfToken?: string;
  };
  if (!resp.ok) {
    throw new Error(data.error ?? `Lỗi xác thực (${resp.status})`);
  }
  return {
    cloudConfigured: true,
    authenticated: true,
    user: data.user,
    csrfToken: data.csrfToken,
  };
}

export async function logoutCloudAccount(): Promise<void> {
  await fetch('/api/v1/auth/logout', { method: 'POST', credentials: 'include' });
}

export async function runCloudDeltaSync(csrfToken: string): Promise<{ pushed: number; pulled: number }> {
  const bundle = await exportUserBackup();
  const localRecords: SyncRecord[] = [
    {
      itemKey: 'prefs:user',
      itemType: 'preferences',
      payloadJson: JSON.stringify(bundle.preferences),
      updatedAt: bundle.preferences.updatedAt,
      deleted: false,
    },
    ...bundle.progress.map((p) => ({
      itemKey: `prog:${p.lessonId}`,
      itemType: 'progress' as const,
      payloadJson: JSON.stringify(p),
      updatedAt: p.updatedAt,
      deleted: false,
    })),
    ...bundle.srsCards.map((c) => ({
      itemKey: `srs:${c.questionId}`,
      itemType: 'srs' as const,
      payloadJson: JSON.stringify(c),
      updatedAt: c.lastReviewedAt,
      deleted: false,
    })),
    ...bundle.notes.map((n) => ({
      itemKey: `note:${n.id}`,
      itemType: 'note' as const,
      payloadJson: JSON.stringify(n),
      updatedAt: n.updatedAt,
      deleted: false,
    })),
    ...bundle.collections.map((col) => ({
      itemKey: `col:${col.id}`,
      itemType: 'collection' as const,
      payloadJson: JSON.stringify(col),
      updatedAt: col.updatedAt,
      deleted: false,
    })),
    ...bundle.bookmarks.map((b) => ({
      itemKey: `bm:${b.kind}:${b.id}`,
      itemType: 'bookmark' as const,
      payloadJson: JSON.stringify(b),
      updatedAt: b.updatedAt,
      deleted: false,
    })),
    ...(await kvDb.videoStates.toArray()).map((vs) => ({
      itemKey: `vs:${vs.videoId}`,
      itemType: 'video_state' as const,
      payloadJson: JSON.stringify(vs),
      updatedAt: vs.updatedAt,
      deleted: false,
    })),
  ];

  const getResp = await fetch('/api/v1/sync/items', { credentials: 'include' });
  if (!getResp.ok) throw new Error('Không thể tải dữ liệu đồng bộ từ máy chủ.');
  const { items: remoteRecords } = (await getResp.json()) as { items: SyncRecord[] };

  const merged = mergeSyncRecords(localRecords, remoteRecords);

  // Apply remote-newer records locally with strict schema validation
  for (const item of merged) {
    if (item.deleted) continue;
    const raw = parseBoundedJson(item.payloadJson, {
      maxBytes: 16_384,
      maxDepth: 6,
      maxKeys: 1000,
      maxArrayLength: 2000,
    });
    if (item.itemType === 'preferences') {
      const valid = UserPreferencesSchema.safeParse(raw);
      if (valid.success) await saveUserPreferences(valid.data);
    } else if (item.itemType === 'progress') {
      const valid = LessonProgressSchema.safeParse(raw);
      if (valid.success) await kvDb.progress.put(valid.data);
    } else if (item.itemType === 'srs') {
      const valid = SrsCardStateSchema.safeParse(raw);
      if (valid.success) await kvDb.srsCards.put(valid.data);
    } else if (item.itemType === 'note') {
      const valid = UserNoteSchema.safeParse(raw);
      if (valid.success) await kvDb.notes.put(valid.data);
    } else if (item.itemType === 'collection') {
      const valid = UserCollectionSchema.safeParse(raw);
      if (valid.success) await kvDb.collections.put(valid.data);
    } else if (item.itemType === 'bookmark') {
      const valid = BookmarkEntrySchema.safeParse(raw);
      if (valid.success) await kvDb.bookmarks.put(valid.data);
    } else if (item.itemType === 'video_state') {
      const valid = VideoStateEntrySchema.safeParse(raw);
      if (valid.success) await kvDb.videoStates.put(valid.data);
    }
  }

  // Push local records in chunks of 100
  for (let i = 0; i < merged.length; i += 100) {
    const chunk = merged.slice(i, i + 100);
    const postResp = await fetch('/api/v1/sync/items', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-CSRF-Token': csrfToken,
      },
      credentials: 'include',
      body: JSON.stringify({ items: chunk }),
    });
    if (!postResp.ok) throw new Error('Đồng bộ lên máy chủ thất bại.');
  }

  return { pushed: merged.length, pulled: remoteRecords.length };
}
