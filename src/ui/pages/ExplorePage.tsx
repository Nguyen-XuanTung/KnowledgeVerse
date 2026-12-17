import { Archive, ArrowRight, Search, SlidersHorizontal } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { resolveReadingStatus } from '../../domain/reading/readingStateEngine.ts';
import type { CategoryV2, LessonProgress, StoryFormat } from '../../domain/schemas/index.ts';
import { audioEngine } from '../../infrastructure/audioEngine.ts';
import { contentClient, type StoryV2Summary } from '../../infrastructure/contentClient.ts';
import { ensureDefaultLocalState, kvDb } from '../../infrastructure/db.ts';
import { StoryCard } from '../components/StoryCard.tsx';
import styles from './discovery.module.css';

const FORMATS = [
  { id: '', label: 'Tất cả định dạng' },
  { id: 'quick_read', label: 'Đọc nhanh' },
  { id: 'story', label: 'Câu chuyện' },
  { id: 'deep_explore', label: 'Khám phá sâu' },
] as const;
const BATCH_SIZE = 12;

const ARCHIVE_LINKS = [
  ['/labs', 'Phòng mô phỏng tương tác'],
  ['/what-if', 'Kho Nếu như 1.x'],
  ['/timelines', 'Dòng thời gian'],
  ['/maps', 'Bản đồ chuyên đề'],
  ['/graph', 'Đồ thị khái niệm'],
  ['/myths', 'Kho Hiểu lầm 1.x'],
  ['/questions', 'Câu hỏi lớn 1.x'],
  ['/videos', 'Video chọn lọc'],
  ['/paths', 'Kho giáo trình nền 1.x'],
] as const;

export function ExplorePage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const format = searchParams.get('format');
  const formatFilter: StoryFormat | '' = format === 'quick_read' || format === 'story' || format === 'deep_explore' ? format : '';
  const v3Only = searchParams.get('edition') === '3.0';
  const topicFilter = searchParams.get('topic') ?? '';
  const hasFilters = Boolean(formatFilter || v3Only || topicFilter);
  const filterToggle = useRef<HTMLButtonElement>(null);
  const [filtersOpen, setFiltersOpen] = useState<boolean>();
  const showFilters = filtersOpen ?? hasFilters;
  const [batch, setBatch] = useState({ query: '', limit: BATCH_SIZE });
  const query = searchParams.toString();
  const visibleLimit = batch.query === query ? batch.limit : BATCH_SIZE;

  const [categories, setCategories] = useState<CategoryV2[]>([]);
  const [stories, setStories] = useState<StoryV2Summary[]>([]);
  const [progress, setProgress] = useState<LessonProgress[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadFailed, setLoadFailed] = useState(false);
  const [loadAttempt, setLoadAttempt] = useState(0);

  useEffect(() => {
    let active = true;
    void Promise.all([
      contentClient.getV2Index(),
      ensureDefaultLocalState().then(() => kvDb.progress.toArray()).catch(() => []),
    ]).then(([v2, rows]) => {
      if (!active) return;
      setCategories(v2.categories);
      setStories(v2.stories);
      setProgress(rows);
    }).catch(() => {
      if (active) setLoadFailed(true);
    }).finally(() => {
      if (active) setLoading(false);
    });
    return () => {
      active = false;
    };
  }, [loadAttempt]);

  const categoryById = useMemo(() => new Map<string, CategoryV2>(categories.map((category) => [category.id, category])), [categories]);
  const progressById = useMemo(() => new Map(progress.map((row) => [row.lessonId, row])), [progress]);

  const countByCategory = useMemo(() => {
    const counts = new Map<string, { total: number; read: number }>();
    for (const story of stories) {
      const count = counts.get(story.categoryId) ?? { total: 0, read: 0 };
      count.total++;
      if (resolveReadingStatus(progressById.get(story.id)) === 'read') count.read++;
      counts.set(story.categoryId, count);
    }
    return counts;
  }, [stories, progressById]);

  const topTopics = useMemo(() => {
    const frequency = new Map<string, number>();
    for (const story of stories) {
      for (const topic of story.topics) frequency.set(topic, (frequency.get(topic) ?? 0) + 1);
    }
    return Array.from(frequency.entries()).sort((a, b) => b[1] - a[1]).slice(0, 12).map(([topic]) => topic);
  }, [stories]);

  const topics = topicFilter && !topTopics.includes(topicFilter) ? [topicFilter, ...topTopics] : topTopics;
  const matchingStories = useMemo(
    () => hasFilters ? stories.filter((story) =>
      (!formatFilter || story.format === formatFilter)
      && (!v3Only || story.edition === '3.0')
      && (!topicFilter || story.topics.includes(topicFilter)),
    ) : [],
    [stories, hasFilters, formatFilter, v3Only, topicFilter],
  );

  const updateFilter = (name: 'format' | 'edition' | 'topic', value: string) => {
    // The browser URL updates before React renders the new route.
    const next = new URLSearchParams(window.location.search);
    const previous = next.toString();
    if (!value || (name === 'edition' && next.get(name) === value)) next.delete(name);
    else next.set(name, value);
    if (next.toString() !== previous) setSearchParams(next);
  };

  const clearFilters = () => {
    const next = new URLSearchParams(window.location.search);
    for (const name of ['format', 'edition', 'topic']) next.delete(name);
    setSearchParams(next);
    filterToggle.current?.focus();
  };

  const handleListenStory = async (storyId: string) => {
    const loaded = await contentClient.getV2StoryBySlugOrId(storyId);
    if (loaded) await audioEngine.playStory(loaded.story);
  };

  if (loading) {
    return <div className="surface-panel" role="status">Đang tải chuyên mục...</div>;
  }

  if (loadFailed) {
    return (
      <div className="surface-panel">
        <p role="alert">Chưa tải được mục lục bài viết.</p>
        <button type="button" className="btn" onClick={() => {
          setLoadFailed(false);
          setLoading(true);
          setLoadAttempt((attempt) => attempt + 1);
        }}>
          Thử lại
        </button>
      </div>
    );
  }

  return (
    <div className={styles.page}>
      <header className={styles.masthead}>
        <p className={styles.kicker}>Mục lục</p>
        <h1 className={styles.pageTitle}>{categories.length} chuyên mục để bắt đầu</h1>
        <p className={styles.intro}>Chọn một chuyên mục để xem bài, hoặc lọc nếu bạn đã biết mình muốn đọc gì.</p>
        <div className={styles.actions}>
          <button
            type="button"
            className="btn"
            ref={filterToggle}
            aria-expanded={showFilters}
            aria-controls="explore-filters"
            onClick={() => setFiltersOpen(!showFilters)}
          >
            <SlidersHorizontal size={17} aria-hidden="true" /> Lọc bài viết{hasFilters ? ' (đang lọc)' : ''}
          </button>
          <Link className={styles.textLink} to="/search">
            <Search size={17} aria-hidden="true" /> Tìm theo từ khóa
          </Link>
        </div>
      </header>

      <div className={styles.filters} id="explore-filters" hidden={!showFilters}>
        <fieldset>
          <legend>Định dạng</legend>
          <div className={`chip-row ${styles.chips}`}>
            {FORMATS.map((choice) => (
              <button
                key={choice.id}
                type="button"
                className="chip"
                aria-pressed={formatFilter === choice.id}
                onClick={() => updateFilter('format', choice.id)}
              >
                {choice.label}
              </button>
            ))}
            <button type="button" className="chip" aria-pressed={v3Only} onClick={() => updateFilter('edition', '3.0')}>
              Chỉ ấn phẩm 3.0
            </button>
          </div>
        </fieldset>
        {topics.length > 0 && (
          <fieldset>
            <legend>Chủ đề</legend>
            <div className={`chip-row ${styles.chips}`}>
              <button type="button" className="chip" aria-pressed={!topicFilter} onClick={() => updateFilter('topic', '')}>
                Mọi chủ đề
              </button>
              {topics.map((topic) => (
                <button key={topic} type="button" className="chip" aria-pressed={topicFilter === topic} onClick={() => updateFilter('topic', topic)}>
                  {topic}
                </button>
              ))}
            </div>
          </fieldset>
        )}
      </div>

      {hasFilters && (
        <section className={styles.shelf} aria-labelledby="explore-results">
          <header className={styles.inlineHeading}>
            <h2 className={styles.sectionTitle} id="explore-results">Bài viết phù hợp</h2>
            <button className="btn btn-sm" type="button" onClick={clearFilters}>Bỏ lọc</button>
          </header>
          <p className={styles.meta} role="status">
            {matchingStories.length > 0
              ? `Đang xem ${Math.min(visibleLimit, matchingStories.length)} trong ${matchingStories.length} bài`
              : 'Không có bài nào khớp. Thử bỏ bớt bộ lọc hoặc tìm theo từ khóa.'}
          </p>
          {matchingStories.length > 0 && (
            <div className="grid-2" id="explore-results-list">
              {matchingStories.slice(0, visibleLimit).map((story) => (
                <StoryCard
                  key={story.id}
                  story={story}
                  category={categoryById.get(story.categoryId)}
                  progress={progressById.get(story.id)}
                  onListen={(id) => void handleListenStory(id)}
                />
              ))}
            </div>
          )}
          {matchingStories.length > visibleLimit && (
            <div>
              <button
                className="btn"
                type="button"
                aria-controls="explore-results-list"
                onClick={() => setBatch({ query, limit: visibleLimit + BATCH_SIZE })}
              >
                Xem thêm {Math.min(BATCH_SIZE, matchingStories.length - visibleLimit)} bài
              </button>
            </div>
          )}
        </section>
      )}

      <section aria-labelledby="explore-categories">
        <h2 className="sr-only" id="explore-categories">Tất cả {categories.length} chuyên mục</h2>
        <ul className={styles.directory}>
          {categories.map((category) => {
            const count = countByCategory.get(category.id) ?? { total: 0, read: 0 };
            return (
              <li key={category.id}>
                <Link to={`/category/${category.slug}`} className={`category-tile ${styles.indexEntry}`}>
                  <span className={styles.indexNumber} aria-hidden="true">{String(category.order).padStart(2, '0')}</span>
                  <div className={styles.indexCopy}>
                    <h3>{category.title}</h3>
                    <p>{category.tagline}</p>
                    <p className={styles.meta}>
                      <span className={styles.categoryDot} aria-hidden="true" style={{ backgroundColor: category.accentColor }} />
                      {count.total} bài{count.read > 0 ? ` · Đã đọc ${count.read}` : ''}
                    </p>
                  </div>
                  <ArrowRight size={18} aria-hidden="true" />
                </Link>
              </li>
            );
          })}
        </ul>
      </section>

      <section className={styles.shelf} aria-labelledby="explore-archive">
        <div className={styles.inlineHeading}>
          <h2 className={styles.sectionTitle} id="explore-archive">Mô phỏng và kho lưu trữ</h2>
          <Archive aria-hidden="true" size={20} />
        </div>
        <ul className={styles.categoryLinks}>
          {ARCHIVE_LINKS.map(([path, label]) => (
            <li key={path}><Link to={path} className={styles.textLink}>{label}</Link></li>
          ))}
        </ul>
      </section>
    </div>
  );
}
