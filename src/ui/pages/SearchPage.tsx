import { Search } from 'lucide-react';
import { useEffect, useMemo, useRef, useState, type KeyboardEvent } from 'react';
import { Link, useLocation, useNavigationType, useSearchParams } from 'react-router-dom';
import { resolveReadingStatus, type ReadingStatus } from '../../domain/reading/readingStateEngine.ts';
import type { LessonProgress } from '../../domain/schemas/index.ts';
import { tokenizeNormalized, type SearchEntityKind, type SearchResult } from '../../domain/search/searchEngine.ts';
import { contentClient, type V2IndexBundle } from '../../infrastructure/contentClient.ts';
import { kvDb } from '../../infrastructure/db.ts';
import { searchClient } from '../../infrastructure/searchClient.ts';
import { CoverImage } from '../components/CoverImage.tsx';
import { Highlight } from '../components/Highlight.tsx';
import { PageError } from '../components/PageState.tsx';
import { ReadingStatusBadge } from '../components/ReadingStatusBadge.tsx';
import { usePageTitle } from '../utils/usePageTitle.ts';
import styles from './search.module.css';

const KIND_LABELS: Record<SearchEntityKind | 'all', string> = {
  all: 'Tất cả',
  story: 'Bài khám phá',
  anthology: 'Tuyển tập',
  what_if: 'Nếu như 1.x',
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

const READING_STATES = [
  ['all', 'Mọi trạng thái đọc'],
  ['unread', 'Chưa đọc'],
  ['in_progress', 'Đang đọc'],
  ['read', 'Đã đọc'],
] as const;

const READABLE_KINDS = new Set<SearchEntityKind>(['story', 'anthology', 'what_if', 'lesson', 'myth', 'big_question']);
const CURRENT_KINDS = new Set<SearchEntityKind>(['story', 'anthology']);

/** The archive holds thousands of short entries; a few are enough until someone asks for more. */
const ARCHIVE_PREVIEW = 5;

const SAMPLES = ['vực mariana', 'pompeii', 'cáp quang dưới biển', 'mắt ong mật', 'khách sạn vô hạn', 'vành đai sao thổ'];

export function SearchPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const query = searchParams.get('q') ?? '';
  // The box owns its text: the address follows a moment later, and would drop fast keystrokes.
  const [text, setText] = useState(query);
  const [kind, setKind] = useState<SearchEntityKind | 'all'>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | ReadingStatus>('all');
  const [progressById, setProgressById] = useState<Record<string, LessonProgress>>({});
  const [index, setIndex] = useState<V2IndexBundle>();
  const [results, setResults] = useState<SearchResult[]>([]);
  const [searching, setSearching] = useState(false);
  const [searchFailed, setSearchFailed] = useState(false);
  const [retry, setRetry] = useState(0);
  const [showArchive, setShowArchive] = useState(true);
  const [expandedFor, setExpandedFor] = useState<string>();
  const input = useRef<HTMLInputElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const location = useLocation();
  const navigationType = useNavigationType();
  usePageTitle(query.trim() ? `Tìm “${query.trim()}”` : 'Tìm kiếm');

  const focusRequested = Boolean((location.state as { focusSearch?: boolean } | null)?.focusSearch);
  useEffect(() => {
    if (focusRequested) input.current?.focus();
  }, [focusRequested, location.key]);

  useEffect(() => {
    let active = true;
    void kvDb.progress.toArray().then((rows) => {
      if (active) setProgressById(Object.fromEntries(rows.map((row) => [row.lessonId, row])));
    }).catch(() => { /* Searching remains available without a local reading history. */ });
    // Pictures and category matches are extras: results stand without them.
    void contentClient.getV2Index().then((v2) => {
      if (active) setIndex(v2);
    }).catch(() => undefined);
    return () => { active = false; };
  }, []);

  const readingStatusById = useMemo(
    () => Object.fromEntries(Object.entries(progressById).map(([id, row]) => [id, resolveReadingStatus(row)])),
    [progressById],
  );

  // Typing replaces the address; anything else (Back, Forward, a link) speaks to the box.
  useEffect(() => {
    if (navigationType !== 'REPLACE') setText(query);
  }, [navigationType, location.key, query]);

  const updateQuery = (value: string, replace: boolean) => {
    setText(value);
    const next = new URLSearchParams(searchParams);
    if (value) next.set('q', value);
    else next.delete('q');
    // Keeps the focus request, so typing never takes the cursor out of the box.
    setSearchParams(next, { replace, state: location.state as unknown });
  };

  useEffect(() => {
    const q = query.trim();
    setSearchFailed(false);
    setSearching(Boolean(q));
    if (!q) {
      setResults([]);
      return;
    }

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

  const storyById = useMemo(() => new Map(index?.stories.map((story) => [story.id, story])), [index]);
  const categoryById = useMemo(() => new Map<string, V2IndexBundle['categories'][number]>(index?.categories.map((category) => [category.id, category])), [index]);
  const matchingCategories = useMemo(() => {
    const words = tokenizeNormalized(query);
    if (words.length === 0) return [];
    return (index?.categories ?? []).filter((category) => {
      const own = new Set(tokenizeNormalized(`${category.title} ${category.shortLabel} ${category.tagline}`));
      return words.every((word) => own.has(word));
    }).slice(0, 3);
  }, [index, query]);

  // Articles come first; the archive only leads when its best answer is far stronger.
  const groups = [
    { id: 'current', title: 'Bài viết và tuyển tập', unit: 'bài và tuyển tập', items: results.filter(({ doc }) => CURRENT_KINDS.has(doc.kind)) },
    { id: 'archive', title: 'Trong kho lưu trữ', unit: 'mục trong kho lưu trữ', items: results.filter(({ doc }) => !CURRENT_KINDS.has(doc.kind)) },
  ].filter((group) => group.items.length > 0);
  if (groups.length === 2 && groups[1]!.items[0]!.score > groups[0]!.items[0]!.score * 2) groups.reverse();

  // Opening the archive applies to this search only; asking for one kind already asks for all of it.
  const archiveOpen = kind !== 'all' || expandedFor === query || groups.length === 1;
  const visibleItems = (group: (typeof groups)[number]) => (
    group.id === 'archive' && !archiveOpen ? group.items.slice(0, ARCHIVE_PREVIEW) : group.items
  );

  const hasFilters = kind !== 'all' || statusFilter !== 'all' || !showArchive;
  const clearFilters = () => {
    setKind('all');
    setStatusFilter('all');
    setShowArchive(true);
  };

  const summary = searching
    ? 'Đang tìm…'
    : results.length > 0
      ? groups.map((group) => `${group.items.length} ${group.unit}`).join(', ')
      : `Không thấy kết quả cho “${query.trim()}”.`;

  /** Arrow keys walk from the box through the results and back. */
  const moveBetweenResults = (event: KeyboardEvent) => {
    if (!['ArrowDown', 'ArrowUp', 'Escape'].includes(event.key)) return;
    const links = [...(list.current?.querySelectorAll<HTMLAnchorElement>('a') ?? [])];
    const at = links.indexOf(document.activeElement as HTMLAnchorElement);
    const fromBox = document.activeElement === input.current;
    if (at === -1 && !(fromBox && event.key === 'ArrowDown')) return;
    if (event.key === 'Escape') input.current?.focus();
    else if (event.key === 'ArrowDown') links[at + 1]?.focus();
    else (links[at - 1] ?? input.current)?.focus();
    event.preventDefault();
  };

  return (
    <div className={styles.page} onKeyDown={moveBetweenResults}>
      <header className={styles.head}>
        <h1 className="page-title">Tìm kiếm</h1>
        <label htmlFor="kv-search-input" className="sr-only">Nhập từ khóa tìm kiếm</label>
        <div className={styles.box}>
          <Search size={22} aria-hidden="true" />
          <input
            ref={input}
            id="kv-search-input"
            type="search"
            className="input"
            value={text}
            autoComplete="off"
            enterKeyHint="search"
            onChange={(event) => updateQuery(event.target.value, true)}
            placeholder="Tên bài, chủ đề hoặc câu hỏi"
          />
        </div>
        <p className={styles.hint}>Gõ không dấu cũng được. Dùng phím ↓ ↑ để đi qua kết quả.</p>

        <details className={styles.filters}>
          <summary>Bộ lọc{hasFilters ? ' (đang áp dụng)' : ''}</summary>
          <div className="chip-row">
            <button type="button" className="chip" aria-pressed={!showArchive} onClick={() => setShowArchive((shown) => !shown)}>
              Chỉ hiện Bài khám phá và Tuyển tập
            </button>
            {READING_STATES.map(([state, label]) => (
              <button key={state} type="button" className="chip" aria-pressed={statusFilter === state} onClick={() => setStatusFilter(state)}>
                {label}
              </button>
            ))}
          </div>
          <div className="chip-row" role="group" aria-label="Lọc theo loại nội dung">
            {(Object.keys(KIND_LABELS) as Array<SearchEntityKind | 'all'>).map((id) => (
              <button key={id} type="button" className="chip" aria-pressed={kind === id} onClick={() => setKind(id)}>
                {KIND_LABELS[id]}
              </button>
            ))}
          </div>
        </details>
      </header>

      {!query.trim() ? (
        <section className={styles.start} aria-labelledby="search-start">
          <h2 className="section-title" id="search-start">Chưa biết tìm gì?</h2>
          <div className="chip-row">
            {SAMPLES.map((sample) => (
              <button key={sample} type="button" className="chip" onClick={() => updateQuery(sample, false)}>{sample}</button>
            ))}
          </div>
          <p>Hoặc <Link to="/explore">xem theo chuyên mục</Link> và chọn điều bạn tò mò.</p>
        </section>
      ) : searchFailed ? (
        <PageError message="Chưa tìm được. Kiểm tra kết nối rồi thử lại nhé." onRetry={() => setRetry((value) => value + 1)} />
      ) : (
        <div ref={list} className={styles.results} aria-busy={searching}>
          <p className={styles.count} role="status">{summary}</p>

          {matchingCategories.length > 0 && (
            <ul className={styles.categories} aria-label="Chuyên mục phù hợp">
              {matchingCategories.map((category) => (
                <li key={category.id}>
                  <Link className="cloth" data-cloth data-tone={category.id} to={`/category/${category.slug}`}>
                    <span>Chuyên mục</span> {category.title}
                  </Link>
                </li>
              ))}
            </ul>
          )}

          {!searching && results.length === 0 && (
            <div className={styles.empty}>
              <p>Thử từ khóa ngắn hơn, hoặc tên một sự vật thay vì cả câu hỏi.</p>
              {hasFilters && <button type="button" className="btn" onClick={clearFilters}>Bỏ bộ lọc</button>}
              <Link className="quiet-link" to="/explore">Xem theo chuyên mục</Link>
            </div>
          )}

          {groups.map((group) => (
            <section key={group.id} aria-labelledby={`search-${group.id}`} data-archive={group.id === 'archive' || undefined}>
              <h2 className="section-title" id={`search-${group.id}`}>{group.title}</h2>
              <div className={`editorial-list ${styles.list}`}>
                {visibleItems(group).map(({ doc }) => {
                  const story = storyById.get(doc.id);
                  const cover = story?.heroAsset ?? (doc.kind === 'anthology' ? index?.anthologies.find((book) => book.id === doc.id)?.heroAsset : undefined);
                  return (
                    <article key={`${doc.kind}-${doc.id}`} className="story-card" data-tone={story?.categoryId} data-media={Boolean(cover)}>
                      <div className="story-card-copy">
                        <div className="story-meta-line">
                          {story ? (
                            <>
                              <span className="tone-label">{categoryById.get(story.categoryId)?.shortLabel}</span>
                              <span>{story.readingMinutes} phút</span>
                            </>
                          ) : <span>{KIND_LABELS[doc.kind]}</span>}
                          {READABLE_KINDS.has(doc.kind) && <ReadingStatusBadge progress={progressById[doc.id]} compact />}
                        </div>
                        <h3 className="story-card-title"><Link to={doc.route}><Highlight text={doc.title} query={query} /></Link></h3>
                        <p className="story-card-dek"><Highlight text={doc.snippet} query={query} /></p>
                      </div>
                      {cover && <div className="story-card-thumb"><CoverImage asset={cover} sizes="(min-width: 640px) 168px, 27vw" /></div>}
                    </article>
                  );
                })}
              </div>
              {visibleItems(group).length < group.items.length && (
                <button type="button" className={`btn ${styles.more}`} onClick={() => setExpandedFor(query)}>
                  Xem thêm {group.items.length - ARCHIVE_PREVIEW} mục trong kho lưu trữ
                </button>
              )}
            </section>
          ))}
        </div>
      )}
    </div>
  );
}
