import { KnowledgeSearchIndex, type SearchDocument, type SearchEntityKind, type SearchResult } from '../domain/search/searchEngine.ts';

let index: KnowledgeSearchIndex | null = null;

interface WorkerRequest {
  id: number;
  type: 'init' | 'search';
  docs?: SearchDocument[];
  query?: string;
  options?: {
    kind?: SearchEntityKind;
    kinds?: SearchEntityKind[];
    domainId?: string;
    categoryId?: string;
    limit?: number;
    readingStatus?: 'unread' | 'in_progress' | 'read';
    readingStatusById?: Record<string, 'unread' | 'in_progress' | 'read'>;
  };
}

self.onmessage = (event: MessageEvent<WorkerRequest>) => {
  const msg = event.data;
  if (msg.type === 'init' && msg.docs) {
    index = new KnowledgeSearchIndex(msg.docs);
    self.postMessage({ id: msg.id, ok: true });
    return;
  }
  if (msg.type === 'search') {
    const results: SearchResult[] = index ? index.search(msg.query ?? '', msg.options ?? {}) : [];
    self.postMessage({ id: msg.id, results });
  }
};
