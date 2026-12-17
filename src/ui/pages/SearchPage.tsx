import { Search } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { resolveReadingStatus, type ReadingStatus } from '../../domain/reading/readingStateEngine.ts';
import type { LessonProgress } from '../../domain/schemas/index.ts';
import type { SearchEntityKind, SearchResult } from '../../domain/search/searchEngine.ts';
import { kvDb } from '../../infrastructure/db.ts';
import { searchClient } from '../../infrastructure/searchClient.ts';
import { ReadingStatusBadge } from '../components/ReadingStatusBadge.tsx';

const KIND_LABELS: Record<SearchEntityKind | 'all', string> = {
  all: 'Tất cả',
  story: 'Bài khám phá',
  anthology: 'Tuyển tập',
  what_if: 'Nếu như (What If?)',
  lesson: 'Bài học',
  myth: 'Hiểu lầm',
  big_question: 'Câu hỏi lớn',
  simulation: 'Mô phỏng',
  video: 'Video',
  concept: 'Khái niệm',
  map: 'Bản đồ',
  timeline: 'Dòng thời gian',
  asset: 'Hình ảnh',
};

const READABLE_KINDS = new Set<SearchEntityKind>(['story', 'anthology', 'what_if', 'lesson', 'myth', 'big_question']);

export function SearchPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const query = searchParams.get('q') ?? '';
  const [kind, setKind] = useState<SearchEntityKind | 'all'>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | ReadingStatus>('all');
  const [progressById, setProgressById] = useState<Record<string, LessonProgress>>({});
  const [results, setResults] = useState<SearchResult[]>([]);
  const [searching, setSearching] = useState(false);
  const [searchFailed, setSearchFailed] = useState(false);
  const [retry, setRetry] = useState(0);
  const [showArchive, setShowArchive] = useState(true);

  useEffect(() => {
    void kvDb.progress.toArray().then((rows) => {
      const map: Record<string, LessonProgress> = {};
      for (const r of rows) map[r.lessonId] = r;
      setProgressById(map);
    }).catch(() => { /* Searching remains available without a local reading history. */ });
  }, []);

  const readingStatusById = useMemo(() => {
    const out: Record<string, ReadingStatus> = {};
    for (const [id, p] of Object.entries(progressById)) {
      out[id] = resolveReadingStatus(p);
    }
    return out;
  }, [progressById]);

  const updateQuery = (value: string, replace: boolean) => {
    const next = new URLSearchParams(searchParams);
    if (value) next.set('q', value);
    else next.delete('q');
    setSearchParams(next, { replace });
  };

  useEffect(() => {
    const q = query.trim();
    setResults([]);
    setSearchFailed(false);
    setSearching(Boolean(q));
    if (!q) return;

    let active = true;
    const timer = setTimeout(() => {
      void searchClient.search(q, {
        kind: kind === 'all' ? undefined : kind,
        kinds: kind === 'all' && !showArchive ? ['story', 'anthology'] : undefined,
        limit: 40,
        readingStatus: statusFilter === 'all' ? undefined : statusFilter,
        readingStatusById,
      }).then((res) => {
        if (active) setResults(res);
      }).catch(() => {
        if (active) setSearchFailed(true);
      }).finally(() => {
        if (active) setSearching(false);
      });
    }, 100);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [query, kind, showArchive, statusFilter, readingStatusById, retry]);

  return (
    <div style={{ display: 'grid', gap: '1.25rem' }}>
      <header className="page-header" style={{ marginBottom: 0 }}>
        <h1 className="page-title">Tìm kiếm toàn kho tri thức</h1>
        <p className="page-subtitle">
          Gõ tên bài, một chủ đề hoặc câu hỏi bạn đang nghĩ tới. Có thể gõ không dấu.
        </p>

        <div style={{ position: 'relative', marginTop: '1rem' }}>
          <label htmlFor="kv-search-input" className="sr-only">Nhập từ khóa tìm kiếm</label>
          <input
            id="kv-search-input"
            type="search"
            className="input"
            value={query}
            onChange={(e) => updateQuery(e.target.value, true)}
            placeholder="Thử gõ: vực mariana, pompeii, vanh dai sao tho, mắt ong mật, cáp quang dưới biển..."
          />
        </div>

        <details style={{ marginTop: '0.75rem' }}>
          <summary>Bộ lọc{kind !== 'all' || statusFilter !== 'all' || !showArchive ? ' (đang áp dụng)' : ''}</summary>
        <div className="chip-row" style={{ marginTop: '0.75rem' }}>
          <button
            type="button"
            className="chip"
            aria-pressed={!showArchive}
            onClick={() => setShowArchive((v) => !v)}
          >
            Chỉ hiện Bài khám phá và Tuyển tập
          </button>
        </div>

        <div className="chip-row" style={{ marginTop: '0.5rem' }}>
          {(Object.keys(KIND_LABELS) as Array<SearchEntityKind | 'all'>).map((k) => (
            <button key={k} type="button" className="chip" aria-pressed={kind === k} onClick={() => setKind(k)}>
              {KIND_LABELS[k]}
            </button>
          ))}
        </div>

        <div className="chip-row" style={{ marginTop: '0.5rem' }} role="group" aria-label="Lọc theo trạng thái đọc">
          {(
            [
              ['all', 'Mọi trạng thái đọc'],
              ['unread', 'Chưa đọc'],
              ['in_progress', 'Đang đọc'],
              ['read', 'Đã đọc'],
            ] as const
          ).map(([st, label]) => (
            <button
              key={st}
              type="button"
              className="chip"
              aria-pressed={statusFilter === st}
              onClick={() => setStatusFilter(st)}
            >
              {label}
            </button>
          ))}
        </div>
        </details>
      </header>

      {!query.trim() ? (
        <div className="surface-panel">
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.6rem', fontWeight: 600 }}>
            <Search size={17} aria-hidden="true" />
            <span>Gợi ý tìm kiếm nhanh</span>
          </div>
          <div className="chip-row">
            {[
              'vực mariana',
              'pompeii',
              'cáp quang dưới biển',
              'mắt ong mật',
              'khách sạn vô hạn',
              'vành đai sao thổ',
            ].map((sample) => (
              <button key={sample} type="button" className="chip" onClick={() => updateQuery(sample, false)}>
                {sample}
              </button>
            ))}
          </div>
        </div>
      ) : searching ? (
        <div className="surface-panel" role="status">Đang tìm…</div>
      ) : searchFailed ? (
        <div className="surface-panel">
          <p role="status">Chưa tìm được. Kiểm tra kết nối rồi thử lại nhé.</p>
          <button type="button" className="btn" onClick={() => setRetry((value) => value + 1)}>Thử lại</button>
        </div>
      ) : results.length === 0 ? (
        <div className="surface-panel">
          Không thấy kết quả cho “{query.trim()}”. Thử từ khóa ngắn hơn hoặc bỏ bớt bộ lọc.
        </div>
      ) : (
        <div className="editorial-list">
          {results.map((r) => (
            <article key={`${r.doc.kind}-${r.doc.id}`} className="editorial-row">
              <div className="chip-row">
                <span className="badge">{KIND_LABELS[r.doc.kind]}</span>
                {READABLE_KINDS.has(r.doc.kind) && (
                  <ReadingStatusBadge progress={progressById[r.doc.id]} compact />
                )}
              </div>
              <h2 style={{ margin: '0.2rem 0', fontSize: '1.1rem' }}>
                <Link to={r.doc.route}>{r.doc.title}</Link>
              </h2>
              <p style={{ margin: 0, fontSize: '0.9rem', color: 'var(--ink-secondary)' }}>{r.doc.snippet}</p>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
