import { Search } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import type { SearchEntityKind, SearchResult } from '../../domain/search/searchEngine.ts';
import { searchClient } from '../../infrastructure/searchClient.ts';

const KIND_LABELS: Record<SearchEntityKind | 'all', string> = {
  all: 'Tất cả',
  lesson: 'Bài học',
  video: 'Video',
  asset: 'Hình ảnh',
  concept: 'Khái niệm',
  timeline: 'Dòng thời gian',
  map: 'Bản đồ',
  simulation: 'Mô phỏng',
};

export function SearchPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [query, setQuery] = useState(searchParams.get('q') ?? '');
  const [kind, setKind] = useState<SearchEntityKind | 'all'>('all');
  const [results, setResults] = useState<SearchResult[]>([]);
  const [searching, setSearching] = useState(false);

  useEffect(() => {
    const q = query.trim();
    if (!q) {
      setResults([]);
      return;
    }
    setSearching(true);
    const timer = setTimeout(() => {
      searchClient
        .search(q, { kind: kind === 'all' ? undefined : kind, limit: 30 })
        .then((res) => {
          setResults(res);
          setSearching(false);
        })
        .catch(() => setSearching(false));
    }, 120);
    return () => clearTimeout(timer);
  }, [query, kind]);

  return (
    <div style={{ display: 'grid', gap: '1.25rem' }}>
      <header className="page-header" style={{ marginBottom: 0 }}>
        <h1 className="page-title">Tìm kiếm tri thức</h1>
        <p className="page-subtitle">
          Hỗ trợ tiếng Việt có dấu, không dấu (ví dụ "ho den", "gian no thoi gian"), thuật ngữ tiếng Anh ("black hole", "time dilation") và tên riêng.
        </p>

        <div style={{ position: 'relative', marginTop: '1rem' }}>
          <label htmlFor="kv-search-input" className="sr-only">Nhập từ khóa tìm kiếm</label>
          <input
            id="kv-search-input"
            type="search"
            className="input"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setSearchParams(e.target.value ? { q: e.target.value } : {});
            }}
            placeholder="Thử gõ: ho den, bau troi xanh, kim tu thap, 23 nguoi..."
          />
        </div>

        <div className="chip-row" style={{ marginTop: '0.75rem' }}>
          {(Object.keys(KIND_LABELS) as Array<SearchEntityKind | 'all'>).map((k) => (
            <button key={k} type="button" className="chip" aria-pressed={kind === k} onClick={() => setKind(k)}>
              {KIND_LABELS[k]}
            </button>
          ))}
        </div>
      </header>

      {!query.trim() ? (
        <div className="surface-panel">
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.6rem', fontWeight: 600 }}>
            <Search size={17} aria-hidden="true" />
            <span>Gợi ý tìm kiếm nhanh</span>
          </div>
          <div className="chip-row">
            {['ho den', 'time dilation', 'tại sao bầu trời có màu xanh', 'tiền tệ', 'kim tự tháp', 'sinh nhật 23 người'].map((sample) => (
              <button key={sample} type="button" className="chip" onClick={() => setQuery(sample)}>
                {sample}
              </button>
            ))}
          </div>
        </div>
      ) : searching ? (
        <div className="surface-panel">Đang tìm trong chỉ mục...</div>
      ) : results.length === 0 ? (
        <div className="surface-panel">
          Không tìm thấy kết quả khớp với "{query}". Hãy thử từ khóa ngắn hơn hoặc chuyển sang tiếng Việt không dấu.
        </div>
      ) : (
        <div className="editorial-list">
          {results.map((r) => (
            <article key={`${r.doc.kind}-${r.doc.id}`} className="editorial-row">
              <div className="chip-row">
                <span className="badge">{KIND_LABELS[r.doc.kind]}</span>
                <span className="badge tabular-nums">Điểm {r.score.toFixed(1)}</span>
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
