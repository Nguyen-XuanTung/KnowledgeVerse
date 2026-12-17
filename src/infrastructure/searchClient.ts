import {
  KnowledgeSearchIndex,
  type SearchEntityKind,
  type SearchResult,
} from '../domain/search/searchEngine.ts';
import { contentClient } from './contentClient.ts';

class SearchClient {
  private worker: Worker | null = null;
  private fallbackIndex: KnowledgeSearchIndex | null = null;
  private initPromise: Promise<void> | null = null;
  private nextId = 1;
  private pending = new Map<number, (val: unknown) => void>();

  private ensureInit(): Promise<void> {
    if (this.initPromise) return this.initPromise;
    this.initPromise = (async () => {
      const docs = await contentClient.getSearchDocs();
      if (typeof Worker !== 'undefined') {
        try {
          this.worker = new Worker(new URL('../workers/search.worker.ts', import.meta.url), {
            type: 'module',
          });
          await new Promise<void>((resolve, reject) => {
            const timeoutId = setTimeout(() => reject(new Error('WORKER_INIT_TIMEOUT')), 4000);
            this.worker!.onerror = () => {
              clearTimeout(timeoutId);
              reject(new Error('WORKER_ERROR'));
            };
            this.worker!.onmessage = (e: MessageEvent<{ id: number; results?: SearchResult[]; ok?: boolean }>) => {
              const resolver = this.pending.get(e.data.id);
              if (resolver) {
                this.pending.delete(e.data.id);
                resolver(e.data.results ?? e.data.ok);
              }
            };
            void this.callWorker({ type: 'init', docs }).then(() => {
              clearTimeout(timeoutId);
              resolve();
            });
          });
          return;
        } catch {
          this.worker?.terminate();
          this.worker = null;
          this.pending.clear();
        }
      }
      this.fallbackIndex = new KnowledgeSearchIndex(docs);
    })().catch((error: unknown) => {
      this.initPromise = null;
      throw error;
    });
    return this.initPromise;
  }

  private callWorker<T>(payload: Record<string, unknown>): Promise<T> {
    const id = this.nextId++;
    return new Promise((resolve) => {
      this.pending.set(id, resolve as (v: unknown) => void);
      this.worker!.postMessage({ id, ...payload });
    });
  }

  async search(
    query: string,
    options: {
      kind?: SearchEntityKind;
      kinds?: SearchEntityKind[];
      domainId?: string;
      categoryId?: string;
      limit?: number;
      readingStatus?: 'unread' | 'in_progress' | 'read';
      readingStatusById?: Record<string, 'unread' | 'in_progress' | 'read'>;
    } = {},
  ): Promise<SearchResult[]> {
    if (!query.trim()) return [];
    await this.ensureInit();
    if (this.worker) {
      return this.callWorker<SearchResult[]>({ type: 'search', query, options });
    }
    return this.fallbackIndex ? this.fallbackIndex.search(query, options) : [];
  }
}

export const searchClient = new SearchClient();
