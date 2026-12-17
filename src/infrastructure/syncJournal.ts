import Dexie, { type DBCore, type DBCoreTransaction } from 'dexie';
import { syncItemKey, type SyncItemType } from '../domain/sync/syncProtocol.ts';

export const syncTables = {
  progress: 'progress',
  srs: 'srsCards',
  note: 'notes',
  collection: 'collections',
  bookmark: 'bookmarks',
  preferences: 'preferences',
  video_state: 'videoStates',
} satisfies Record<SyncItemType, string>;

export interface LocalChange {
  itemKey: string;
  itemType: SyncItemType;
  mutationId: string;
  blocked?: true;
}

const ignored = new WeakSet<DBCoreTransaction>();
const tableTypes = new Map(Object.entries(syncTables).map(([type, table]) => [table, type as SyncItemType]));

export function ignoreCurrentSyncTransaction(): void {
  const transaction = Dexie.currentTransaction?.idbtrans;
  if (!transaction) throw new Error('Missing local transaction');
  ignored.add(transaction);
}

// Add the journal to the underlying IndexedDB transaction. A local edit and
// its pending sync intent must both commit, including deletes through clear().
export function installSyncJournal(db: Dexie): void {
  db.use({
    stack: 'dbcore',
    name: 'local-sync-journal',
    create(core: DBCore): DBCore {
      return {
        ...core,
        transaction(stores, mode, opts) {
          const track = mode === 'readwrite' && stores.some(name => tableTypes.has(name));
          return core.transaction(track ? [...new Set([...stores, 'syncChanges'])] : stores, mode, opts);
        },
        table(name) {
          const table = core.table(name);
          const itemType = tableTypes.get(name);
          if (!itemType) return table;
          const journal = core.table('syncChanges');
          const extract = table.schema.primaryKey.extractKey!;
          return {
            ...table,
            mutate(req) {
              if (ignored.has(req.trans)) return table.mutate(req);
              // Existing values are needed to capture bookmark kind and range deletes.
              const values = req.type === 'deleteRange'
                ? table.query({ trans: req.trans, values: true, query: { index: table.schema.primaryKey, range: req.range } })
                    .then(result => result.result)
                : req.type === 'delete' ? table.getMany({ trans: req.trans, keys: req.keys })
                  : Dexie.Promise.resolve(req.values);
              return values.then(entries => table.mutate(req).then(result => {
                const changes: LocalChange[] = [];
                for (const [index, row] of entries.entries()) {
                  if (!row || Object.hasOwn(result.failures, index)) continue;
                  const id: unknown = extract(row);
                  if (typeof id !== 'string' || (itemType === 'preferences' && id !== 'user')) continue;
                  changes.push({ itemKey: syncItemKey(itemType, id, row), itemType, mutationId: crypto.randomUUID() });
                }
                if (!changes.length) return result;
                return journal.mutate({ type: 'put', trans: req.trans, values: changes }).then(written => {
                  if (written.numFailures) {
                    req.trans.abort();
                    throw new Error('Unable to retain pending sync changes');
                  }
                  return result;
                });
              }));
            },
          };
        },
      };
    },
  });
}
