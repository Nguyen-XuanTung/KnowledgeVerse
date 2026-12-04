export interface SyncRecord {
  itemKey: string;
  itemType: 'progress' | 'srs' | 'note' | 'collection' | 'bookmark' | 'preferences' | 'video_state';
  payloadJson: string;
  updatedAt: string;
  deleted: boolean;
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

    if (remoteTime > localTime) {
      merged.set(rItem.itemKey, rItem);
    } else if (remoteTime === localTime && rItem.deleted && !lItem.deleted) {
      // Deterministic tie-breaker: keep newer or higher lexical payload if exact same ms
      merged.set(rItem.itemKey, rItem.payloadJson >= lItem.payloadJson ? rItem : lItem);
    }
  }

  return Array.from(merged.values()).sort((a, b) => a.itemKey.localeCompare(b.itemKey));
}
