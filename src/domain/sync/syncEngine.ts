export interface SyncRecord {
  itemKey: string;
  itemType: 'progress' | 'srs' | 'note' | 'collection' | 'bookmark' | 'preferences' | 'video_state';
  payloadJson: string;
  updatedAt: string;
  deleted: boolean;
}

function tryMergeConcurrentNote(local: SyncRecord, remote: SyncRecord, localTime: number, remoteTime: number): SyncRecord | null {
  if (local.itemType !== 'note' || remote.itemType !== 'note') return null;
  if (local.deleted || remote.deleted) return null;
  try {
    const lData = JSON.parse(local.payloadJson) as Record<string, unknown>;
    const rData = JSON.parse(remote.payloadJson) as Record<string, unknown>;
    const lText = typeof lData.noteText === 'string' ? lData.noteText.trim() : '';
    const rText = typeof rData.noteText === 'string' ? rData.noteText.trim() : '';
    if (!lText || !rText || lText === rText) return null;
    if (lText.includes(rText) && localTime >= remoteTime) return null;
    if (rText.includes(lText) && remoteTime >= localTime) return null;

    const newer = remoteTime >= localTime ? { data: rData, text: rText } : { data: lData, text: lText };
    const older = remoteTime >= localTime ? { data: lData, text: lText } : { data: rData, text: rText };
    const mergedText = `${newer.text}\n\n[Bản ghi thiết bị khác]: ${older.text}`;
    const bumpedIso = new Date(Math.max(localTime, remoteTime) + 1).toISOString();
    const mergedPayload = { ...newer.data, noteText: mergedText, updatedAt: bumpedIso };
    return {
      itemKey: local.itemKey,
      itemType: 'note',
      payloadJson: JSON.stringify(mergedPayload),
      updatedAt: bumpedIso,
      deleted: false,
    };
  } catch {
    return null;
  }
}

function tryMergeProgressRecord(local: SyncRecord, remote: SyncRecord, localTime: number, remoteTime: number): SyncRecord | null {
  if (local.itemType !== 'progress' || remote.itemType !== 'progress') return null;
  if (local.deleted || remote.deleted) return null;
  try {
    const lData = JSON.parse(local.payloadJson) as Record<string, unknown>;
    const rData = JSON.parse(remote.payloadJson) as Record<string, unknown>;
    const lManualMs = typeof lData.manualStatusAt === 'string' ? Date.parse(lData.manualStatusAt) || 0 : 0;
    const rManualMs = typeof rData.manualStatusAt === 'string' ? Date.parse(rData.manualStatusAt) || 0 : 0;

    // Choose authoritative status source: newer explicit manual action wins over auto-progress
    let useLocalStatus = localTime >= remoteTime;
    if (lManualMs > 0 && lManualMs >= rManualMs && lManualMs >= remoteTime) {
      useLocalStatus = true;
    } else if (rManualMs > 0 && rManualMs > lManualMs && rManualMs >= localTime) {
      useLocalStatus = false;
    }

    const statusSrc = useLocalStatus ? lData : rData;
    const newerRecord = remoteTime >= localTime ? rData : lData;
    const mergedActive = Math.max(
      typeof lData.activeSeconds === 'number' ? lData.activeSeconds : 0,
      typeof rData.activeSeconds === 'number' ? rData.activeSeconds : 0,
    );
    const lFirst = typeof lData.firstOpenedAt === 'string' ? Date.parse(lData.firstOpenedAt) : NaN;
    const rFirst = typeof rData.firstOpenedAt === 'string' ? Date.parse(rData.firstOpenedAt) : NaN;
    const firstOpenedAt =
      Number.isFinite(lFirst) && Number.isFinite(rFirst)
        ? (lFirst <= rFirst ? lData.firstOpenedAt : rData.firstOpenedAt)
        : (lData.firstOpenedAt ?? rData.firstOpenedAt);

    const isManualUnread = statusSrc.statusOrigin === 'manual' && statusSrc.readCompleted === false;
    const completedLayers = isManualUnread
      ? []
      : Array.from(
          new Set([
            ...(Array.isArray(lData.completedLayers) ? lData.completedLayers : []),
            ...(Array.isArray(rData.completedLayers) ? rData.completedLayers : []),
          ]),
        );

    const bumpedIso = new Date(Math.max(localTime, remoteTime, lManualMs, rManualMs) + 1).toISOString();
    const mergedPayload = {
      ...newerRecord,
      readingStatus: statusSrc.readingStatus,
      readCompleted: Boolean(statusSrc.readCompleted),
      statusOrigin: statusSrc.statusOrigin,
      manualStatusAt: statusSrc.manualStatusAt,
      scrollRatio: isManualUnread
        ? 0
        : Math.max(
            typeof statusSrc.scrollRatio === 'number' ? statusSrc.scrollRatio : 0,
            typeof newerRecord.scrollRatio === 'number' ? newerRecord.scrollRatio : 0,
          ),
      completedLayers,
      activeSeconds: mergedActive,
      ...(firstOpenedAt ? { firstOpenedAt } : {}),
      updatedAt: bumpedIso,
    };

    return {
      itemKey: local.itemKey,
      itemType: 'progress',
      payloadJson: JSON.stringify(mergedPayload),
      updatedAt: bumpedIso,
      deleted: false,
    };
  } catch {
    return null;
  }
}

export function mergeSyncRecords(local: SyncRecord[], remote: SyncRecord[]): SyncRecord[] {
  const merged = new Map<string, SyncRecord>();

  for (const item of local) {
    merged.set(item.itemKey, item);
  }

  for (const rItem of remote) {
    const lItem = merged.get(rItem.itemKey);
    if (!lItem) {
      merged.set(rItem.itemKey, rItem);
      continue;
    }

    const localTime = Date.parse(lItem.updatedAt) || 0;
    const remoteTime = Date.parse(rItem.updatedAt) || 0;

    const mergedNote = tryMergeConcurrentNote(lItem, rItem, localTime, remoteTime);
    if (mergedNote) {
      merged.set(rItem.itemKey, mergedNote);
      continue;
    }

    const mergedProgress = tryMergeProgressRecord(lItem, rItem, localTime, remoteTime);
    if (mergedProgress) {
      merged.set(rItem.itemKey, mergedProgress);
      continue;
    }

    if (remoteTime > localTime) {
      merged.set(rItem.itemKey, rItem);
    } else if (remoteTime === localTime && rItem.deleted && !lItem.deleted) {
      // Deterministic tie-breaker: keep newer or higher lexical payload if exact same ms
      merged.set(rItem.itemKey, rItem.payloadJson >= lItem.payloadJson ? rItem : lItem);
    }
  }

  return Array.from(merged.values()).sort((a, b) => a.itemKey.localeCompare(b.itemKey));
}
