import {
  localIdFor,
  readSyncValue,
  SYNC_WRITE_BATCH,
  SyncReadPageSchema,
  SyncReplySchema,
  syncItemKey,
  type SyncMutation,
  type SyncReply,
  type SyncVersion,
} from '../domain/sync/syncProtocol.ts';
import { ensureDefaultLocalState, kvDb, profileSyncLockName, SYNC_CONSENT_KEY } from './db.ts';
import { assertCurrentProfile, requireCurrentSession } from './readingProfile.ts';
import { ignoreCurrentSyncTransaction, syncTables } from './syncJournal.ts';

const SYNC_PATH = '/api/v2/sync/items';
const MAX_WRITE_BATCHES = 6;

export async function getCloudSyncStatus() {
  if (!kvDb.accountId) return { enabled: false, conflicts: 0, pending: 0, blocked: 0 };
  const [enabled, conflicts, pending, blocked] = await Promise.all([
    kvDb.profileMeta.get(SYNC_CONSENT_KEY), kvDb.syncConflicts.count(), kvDb.syncChanges.count(),
    kvDb.syncChanges.filter(change => Boolean(change.blocked)).count(),
  ]);
  return { enabled: Boolean(enabled), conflicts, pending: pending - blocked, blocked };
}

export async function setCloudSyncEnabled(enabled: boolean): Promise<void> {
  if (!enabled) {
    await kvDb.profileMeta.delete(SYNC_CONSENT_KEY);
    return;
  }
  const owner = kvDb.accountId;
  if (!owner || !navigator.locks) throw new Error('Hãy mở hồ sơ tài khoản để đồng bộ.');
  await navigator.locks.request(profileSyncLockName(owner), { ifAvailable: true }, async lock => {
    if (!lock) throw new Error('Hồ sơ này đang xử lý dữ liệu. Hãy thử lại sau.');
    const { user } = await requireCurrentSession();
    assertCurrentProfile(user.id);
    await kvDb.profileMeta.put({ key: SYNC_CONSENT_KEY });
  });
}

export async function exportSyncConflicts() {
  if (!kvDb.accountId) throw new Error('Chỉ hồ sơ tài khoản có bản xung đột.');
  assertCurrentProfile(kvDb.accountId);
  return kvDb.syncConflicts.toArray();
}

function inSyncTransaction<T>(fn: () => Promise<T>): Promise<T> {
  return kvDb.transaction(
    'rw',
    [...Object.values(syncTables), 'syncChanges', 'syncOutbox', 'syncVersions', 'syncConflicts'],
    fn,
  );
}

async function prepareBatch(): Promise<SyncMutation[]> {
  return inSyncTransaction(async () => {
    const queued = await kvDb.syncOutbox.limit(SYNC_WRITE_BATCH).toArray();
    if (queued.length) return queued;
    const intents = await kvDb.syncChanges.filter(change => !change.blocked).limit(SYNC_WRITE_BATCH).toArray();
    const items: SyncMutation[] = [];
    for (const intent of intents) {
      const id = localIdFor(intent);
      const row = await kvDb.table<object>(syncTables[intent.itemType]).get(id);
      const deleted = !row || syncItemKey(intent.itemType, id, row) !== intent.itemKey;
      const item: SyncMutation = {
        ...intent,
        deleted,
        payloadJson: deleted ? 'null' : JSON.stringify(row),
        baseRevision: (await kvDb.syncVersions.get(intent.itemKey))?.revision ?? 0,
      };
      try {
        readSyncValue(item);
        items.push(item);
      } catch {
        // Keep the row and its intent local. A subsequent edit can make it syncable.
        await kvDb.syncChanges.put({ ...intent, blocked: true });
      }
    }
    await kvDb.syncOutbox.bulkPut(items);
    return items;
  });
}

async function applyVersion(item: SyncVersion): Promise<void> {
  const id = localIdFor(item);
  const value = readSyncValue(item);
  const table = kvDb.table(syncTables[item.itemType]);
  if (value) await table.put(value);
  else await table.delete(id);
  await kvDb.syncVersions.put({ itemKey: item.itemKey, revision: item.revision });
}

async function acknowledge(batch: SyncMutation[], results: SyncReply[]): Promise<number> {
  if (batch.length !== results.length) throw new Error('Máy chủ chưa xác nhận đủ các thay đổi.');
  const byId = new Map(results.map(result => [result.mutationId, result]));
  return inSyncTransaction(async () => {
    ignoreCurrentSyncTransaction();
    let pushed = 0;
    for (const op of batch) {
      const ack = byId.get(op.mutationId);
      const current = ack?.current;
      if (!ack || !current || current.itemKey !== op.itemKey || current.itemType !== op.itemType ||
          current.revision < op.baseRevision) throw new Error('Phản hồi đồng bộ không khớp với dữ liệu đã gửi.');
      const stored = await kvDb.syncOutbox.get(op.itemKey);
      if (stored?.mutationId !== op.mutationId) throw new Error('Yêu cầu đồng bộ đã thay đổi.');
      const latest = await kvDb.syncChanges.get(op.itemKey);
      const exactIntent = latest?.mutationId === op.mutationId;
      if (ack.acceptedRevision !== null) {
        if (ack.acceptedRevision !== op.baseRevision + 1 || current.revision < ack.acceptedRevision) {
          throw new Error('Máy chủ trả về phiên bản không hợp lệ.');
        }
        pushed += 1;
        if (exactIntent) {
          await applyVersion(current);
          await kvDb.syncChanges.delete(op.itemKey);
        } else {
          // This upload is an ancestor of the edit still on screen, even if
          // another device wrote again before a retry reached the server.
          await kvDb.syncVersions.put({ itemKey: op.itemKey, revision: ack.acceptedRevision });
        }
      } else if (exactIntent) {
        if (op.deleted && !current.deleted) {
          // The user asked to remove the item. Retry on the observed version.
          await kvDb.syncVersions.put({ itemKey: op.itemKey, revision: current.revision });
          await kvDb.syncChanges.put({ ...latest, mutationId: crypto.randomUUID() });
        } else {
          const localValue = readSyncValue(op);
          const remoteValue = readSyncValue(current);
          if (localValue && JSON.stringify(localValue) !== JSON.stringify(remoteValue)) {
            await kvDb.syncConflicts.put({ mutationId: op.mutationId, local: op, remote: current });
          }
          await applyVersion(current);
          await kvDb.syncChanges.delete(op.itemKey);
        }
      }
      await kvDb.syncOutbox.delete(op.itemKey);
    }
    return pushed;
  });
}

async function applyPage(items: SyncVersion[]): Promise<number> {
  return inSyncTransaction(async () => {
    ignoreCurrentSyncTransaction();
    let pulled = 0;
    for (const item of items) {
      const known = await kvDb.syncVersions.get(item.itemKey);
      if ((known?.revision ?? 0) >= item.revision || await kvDb.syncChanges.get(item.itemKey)) continue;
      await applyVersion(item);
      pulled += 1;
    }
    return pulled;
  });
}

export async function runCloudDeltaSync(): Promise<{ pushed: number; pulled: number; pending: number; conflicts: number }> {
  const ownerId = kvDb.accountId;
  if (!ownerId || !navigator.locks) throw new Error('Hãy mở hồ sơ tài khoản để đồng bộ.');
  return navigator.locks.request(profileSyncLockName(ownerId), { ifAvailable: true }, async lock => {
    if (!lock) throw new Error('Đồng bộ đang chạy ở một thẻ khác.');
    const assertOwner = async () => {
      assertCurrentProfile(ownerId);
      if (!await kvDb.profileMeta.get(SYNC_CONSENT_KEY)) throw new Error('Hồ sơ chưa bật đồng bộ.');
    };
    await assertOwner();
    const session = await requireCurrentSession();
    await ensureDefaultLocalState();
    const headers = { 'X-CSRF-Token': session.csrfToken };
    let pushed = 0;
    let pulled = 0;
    for (let i = 0; i < MAX_WRITE_BATCHES; i++) {
      const items = await prepareBatch();
      if (!items.length) {
        if ((await getCloudSyncStatus()).pending) continue;
        break;
      }
      await assertOwner();
      const response = await fetch(SYNC_PATH, {
        method: 'POST', credentials: 'same-origin', cache: 'no-store', signal: AbortSignal.timeout(15_000),
        headers: { ...headers, 'Content-Type': 'application/json' }, body: JSON.stringify({ items }),
      }).catch(() => undefined);
      if (!response?.ok) throw new Error('Chưa gửi được thay đổi. Bản trên thiết bị vẫn được giữ để thử lại.');
      const reply = SyncReplySchema.parse(await response.json());
      if (reply.userId !== ownerId) throw new Error('Tài khoản trả về không khớp hồ sơ này.');
      await assertOwner();
      pushed += await acknowledge(items, reply.results);
    }
    let after = '';
    const cursors = new Set<string>();
    for (;;) {
      await assertOwner();
      const response = await fetch(`${SYNC_PATH}?after=${encodeURIComponent(after)}`, {
        credentials: 'same-origin', cache: 'no-store', headers, signal: AbortSignal.timeout(15_000),
      }).catch(() => undefined);
      if (!response?.ok) throw new Error('Chưa nhận được thay đổi từ tài khoản. Hãy thử lại.');
      const page = SyncReadPageSchema.parse(await response.json());
      if (page.userId !== ownerId || (page.nextAfter !== null && (
        cursors.has(page.nextAfter) || page.nextAfter !== page.items.at(-1)?.itemKey
      ))) {
        throw new Error('Không xác nhận được hồ sơ hoặc trang dữ liệu từ máy chủ.');
      }
      await assertOwner();
      pulled += await applyPage(page.items);
      if (page.nextAfter === null) break;
      cursors.add(page.nextAfter);
      after = page.nextAfter;
    }
    const { pending, conflicts } = await getCloudSyncStatus();
    return { pushed, pulled, pending, conflicts };
  });
}

export async function tryAutoCloudSync(forcePull = false): Promise<boolean> {
  if (!kvDb.accountId || navigator.onLine === false) return false;
  try {
    const state = await getCloudSyncStatus();
    if (!state.enabled || (!forcePull && !state.pending)) return false;
    await runCloudDeltaSync();
    return true;
  } catch {
    return false;
  }
}
