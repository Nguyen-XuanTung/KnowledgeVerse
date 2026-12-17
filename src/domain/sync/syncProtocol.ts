import { z } from 'zod';
import {
  BookmarkEntrySchema,
  LessonProgressSchema,
  SrsCardStateSchema,
  UserCollectionSchema,
  UserNoteSchema,
  UserPreferencesSchema,
  VideoStateEntrySchema,
} from '../schemas/user.ts';
import { parseBoundedJson } from '../security/safeJson.ts';

export const SYNC_WRITE_BATCH = 16;
export const SYNC_READ_PAGE = 50;

const payloadSchemas = {
  progress: LessonProgressSchema,
  srs: SrsCardStateSchema,
  note: UserNoteSchema,
  collection: UserCollectionSchema,
  bookmark: BookmarkEntrySchema,
  preferences: UserPreferencesSchema,
  video_state: VideoStateEntrySchema,
};
const prefixes = {
  progress: 'prog:', srs: 'srs:', note: 'note:', collection: 'col:',
  bookmark: 'bm:', preferences: 'prefs:', video_state: 'vs:',
};
const primaryFields = {
  progress: 'lessonId', srs: 'questionId', note: 'id', collection: 'id',
  bookmark: 'id', preferences: 'key', video_state: 'videoId',
};
export type SyncItemType = keyof typeof payloadSchemas;

const ItemSchema = z.object({
  itemKey: z.string().min(2).max(160),
  itemType: z.enum(['progress', 'srs', 'note', 'collection', 'bookmark', 'preferences', 'video_state']),
  payloadJson: z.string().max(16_384),
  deleted: z.boolean(),
});
export const SyncVersionSchema = ItemSchema.extend({
  revision: z.number().int().positive(),
});
export const SyncMutationSchema = ItemSchema.extend({
  baseRevision: z.number().int().nonnegative(),
  mutationId: z.uuid(),
});
export const SyncMutationBatchSchema = z.object({
  items: z.array(SyncMutationSchema).min(1).max(SYNC_WRITE_BATCH),
});
export const SyncReplySchema = z.object({
  userId: z.string(),
  results: z.array(z.object({
    mutationId: z.uuid(),
    acceptedRevision: z.number().int().positive().nullable(),
    current: SyncVersionSchema.nullable(),
  })).max(SYNC_WRITE_BATCH),
});
export const SyncReadPageSchema = z.object({
  userId: z.string(),
  items: z.array(SyncVersionSchema).max(SYNC_READ_PAGE),
  nextAfter: z.string().max(160).nullable(),
});

export type SyncVersion = z.infer<typeof SyncVersionSchema>;
export type SyncMutation = z.infer<typeof SyncMutationSchema>;
export type SyncReply = z.infer<typeof SyncReplySchema>['results'][number];

export function syncItemKey(type: SyncItemType, localId: string, value?: object): string {
  if (type === 'bookmark') {
    const kind = BookmarkEntrySchema.shape.kind.parse((value as { kind?: unknown } | undefined)?.kind);
    return `bm:${kind}:${localId}`;
  }
  return prefixes[type] + localId;
}

export function localIdFor(item: Pick<SyncVersion, 'itemType' | 'itemKey'>): string {
  const { itemType, itemKey } = item;
  const prefix = prefixes[itemType];
  if (!itemKey.startsWith(prefix)) throw new Error('INVALID_SYNC_KEY');
  let id = itemKey.slice(prefix.length);
  if (itemType === 'bookmark') {
    const separator = id.indexOf(':');
    BookmarkEntrySchema.shape.kind.parse(id.slice(0, separator));
    id = id.slice(separator + 1);
  }
  if (!id || (itemType === 'preferences' && id !== 'user')) throw new Error('INVALID_SYNC_KEY');
  return id;
}

export function readSyncValue(item: z.infer<typeof ItemSchema>): Record<string, unknown> | null {
  const localId = localIdFor(item);
  if (item.deleted) {
    if (item.payloadJson !== 'null') throw new Error('INVALID_TOMBSTONE');
    return null;
  }
  const raw = parseBoundedJson(item.payloadJson, {
    maxBytes: 16_384, maxDepth: 6, maxKeys: 1000, maxArrayLength: 2000,
  });
  const value = payloadSchemas[item.itemType].parse(raw);
  const id = item.itemType === 'preferences' ? 'user' : (value as Record<string, unknown>)[primaryFields[item.itemType]];
  if (id !== localId || syncItemKey(item.itemType, localId, value) !== item.itemKey) {
    throw new Error('INVALID_SYNC_KEY');
  }
  return { ...value, ...(item.itemType === 'preferences' ? { key: 'user' } : {}) };
}
