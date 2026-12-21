import { Search, SlidersHorizontal } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { resolveReadingStatus } from '../../domain/reading/readingStateEngine.ts';
import type { CategoryV2, StoryFormat } from '../../domain/schemas/index.ts';
import { audioEngine } from '../../infrastructure/audioEngine.ts';
import { contentClient, type StoryV2Summary } from '../../infrastructure/contentClient.ts';
import { CoverImage } from '../components/CoverImage.tsx';
import { PageError, PageLoading } from '../components/PageState.tsx';
import { StoryCard } from '../components/StoryCard.tsx';
import { countByCategory } from '../components/categoryCounts.ts';
import { shelveCategories } from '../components/categoryGroups.ts';
import { dailyHash, todayKey } from '../utils/dailyOrder.ts';
import { usePageTitle } from '../utils/usePageTitle.ts';
import { useReadingProgress } from '../utils/useReadingProgress.ts';
import styles from './explore.module.css';

const FORMATS = [
  { id: '', label: 'Tất cả định dạng' },
  { id: 'quick_read', label: 'Đọc nhanh' },
  { id: 'story', label: 'Câu chuyện' },
  { id: 'deep_explore', label: 'Khám phá sâu' },
] as const;
const BATCH_SIZE = 12;

const TOOL_LINKS = [
  ['/labs', 'Phòng mô phỏng tương tác'],
  ['/maps', 'Bản đồ chuyên đề'],
  ['/timelines', 'Dòng thời gian'],
  ['/graph', 'Đồ thị khái niệm'],
  ['/videos', 'Video chọn lọc'],
] as const;

const ARCHIVE_LINKS = [
  ['/what-if', 'Kho Nếu như 1.x'],
  ['/myths', 'Kho Hiểu lầm 1.x'],
  ['/questions', 'Câu hỏi lớn 1.x'],
  ['/paths', 'Kho giáo trình nền 1.x'],
] as const;

export function ExplorePage() {
  usePageTitle('Khám phá');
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
  const { progress, settled } = useReadingProgress();
  const [indexLoading, setIndexLoading] = useState(true);
  const loading = indexLoading || !settled;
  const [loadFailed, setLoadFailed] = useState(false);
  const [loadAttempt, setLoadAttempt] = useState(0);

  useEffect(() => {
    let active = true;
    void contentClient.getV2Index().then((v2) => {
      if (!active) return;
      setCategories(v2.categories);
      setStories(v2.stories);
    }).catch(() => {
      if (active) setLoadFailed(true);
    }).finally(() => {
      if (active) setIndexLoading(false);
    });
    return () => {
      active = false;
    };
  }, [loadAttempt]);

  const categoryById = useMemo(() => new Map<string, CategoryV2>(categories.map((category) => [category.id, category])), [categories]);
  const progressById = useMemo(() => new Map(progress.map((row) => [row.lessonId, row])), [progress]);

  const counts = useMemo(() => countByCategory(stories, progressById), [stories, progressById]);

  // Two real titles say more about a category than its description. They change daily, unread first.
  const samplesByCategory = useMemo(() => {
    const today = todayKey();
    const ranked = [...stories].sort((a, b) =>
      Number(resolveReadingStatus(progressById.get(a.id)) === 'read') - Number(resolveReadingStatus(progressById.get(b.id)) === 'read')
      || dailyHash(`${today}:${a.id}`) - dailyHash(`${today}:${b.id}`));
    const samples = new Map<string, StoryV2Summary[]>();
    for (const story of ranked) samples.set(story.categoryId, [...(samples.get(story.categoryId) ?? []), story]);
    return samples;
  }, [stories, progressById]);

  const groups = useMemo(() => {
    const usedPictures = new Set<string>();
    return shelveCategories(categories).map((group) => {
      const pictured = group.categories
        .flatMap((category) => samplesByCategory.get(category.id) ?? [])
        .filter(({ heroAsset }) => heroAsset && !heroAsset.localPath.endsWith('.svg') && heroAsset.width > heroAsset.height && !usedPictures.has(heroAsset.localPath))
        .sort((a, b) => dailyHash(a.id + todayKey()) - dailyHash(b.id + todayKey()))[0];
      if (pictured?.heroAsset) usedPictures.add(pictured.heroAsset.localPath);
      return { ...group, pictured };
    });
  }, [categories, samplesByCategory]);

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

  if (loading) return <PageLoading label="Đang tải chuyên mục..." />;

  if (loadFailed) {
    return (
      <PageError message="Chưa tải được mục lục bài viết." onRetry={() => {
        setLoadFailed(false);
        setIndexLoading(true);
        setLoadAttempt((attempt) => attempt + 1);
      }} />
    );
  }

  return (
    <div className={styles.page}>
      <header className={styles.masthead}>
        <h1 className="page-title">{categories.length} chuyên mục, {stories.length} bài viết</h1>
        <p className="page-subtitle">Mỗi chuyên mục trả lời một kiểu tò mò khác nhau. Không có thứ tự bắt buộc.</p>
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
          <Link className="quiet-link" to="/search" state={{ focusSearch: true }}>
            <Search size={17} aria-hidden="true" /> Tìm theo từ khóa
          </Link>
        </div>
      </header>

      <div className={styles.filters} id="explore-filters" hidden={!showFilters}>
        <fieldset>
          <legend>Định dạng</legend>
          <div className="chip-row">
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
            <div className="chip-row">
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
        <section className={styles.results} aria-labelledby="explore-results">
          <header className="section-head">
            <h2 className="section-title" id="explore-results">Bài viết phù hợp</h2>
            <button className="btn btn-sm" type="button" onClick={clearFilters}>Bỏ lọc</button>
          </header>
          <p className={styles.count} role="status">
            {matchingStories.length > 0
              ? `Đang xem ${Math.min(visibleLimit, matchingStories.length)} trong ${matchingStories.length} bài`
              : 'Không có bài nào khớp. Thử bỏ bớt bộ lọc hoặc tìm theo từ khóa.'}
          </p>
          {matchingStories.length > 0 && (
            <div className={styles.resultList} id="explore-results-list">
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

      {groups.map((group) => (
        <section key={group.id} className={styles.group} aria-labelledby={`shelf-${group.id}`}>
          <header>
            <h2 className="section-title" id={`shelf-${group.id}`}>{group.title}</h2>
            <p>{group.note}</p>
            {group.pictured?.heroAsset && (
              <Link className={styles.picture} to={`/story/${group.pictured.slug}`}>
                <CoverImage asset={group.pictured.heroAsset} sizes="(min-width: 1140px) 300px, (min-width: 62em) 26vw, calc(100vw - 2rem)" />
                <span>{group.pictured.title}</span>
              </Link>
            )}
          </header>
          <ul className={styles.categories}>
            {group.categories.map((category, index) => {
              const count = counts.get(category.id) ?? { total: 0, read: 0 };
              const samples = (samplesByCategory.get(category.id) ?? []).filter((story) => story !== group.pictured)
                .slice(0, index === group.categories.length - 1 && index % 2 === 0 ? 4 : 2);
              return (
                <li key={category.id} data-tone={category.id}>
                  <article className={`category-tile ${styles.category}`}>
                    <span className={`cloth ${styles.spine}`} aria-hidden="true" />
                    <h3>
                      <Link to={`/category/${category.slug}`}>{category.title}</Link>
                      <span className={styles.count}>{count.total} bài{count.read > 0 ? `, đã đọc ${count.read}` : ''}</span>
                    </h3>
                    <p>{category.tagline}</p>
                    <ul>
                      {samples.map((story) => (
                        <li key={story.id}><Link to={`/story/${story.slug}`}>{story.title}</Link></li>
                      ))}
                    </ul>
                  </article>
                </li>
              );
            })}
          </ul>
        </section>
      ))}

      <section className={styles.group} aria-labelledby="explore-archive">
        <header>
          <h2 className="section-title" id="explore-archive">Mô phỏng và kho lưu trữ</h2>
          <p>Công cụ để tự tay thử, cùng toàn bộ bài của phiên bản 1.x.</p>
        </header>
        <div className={styles.archive}>
          <ul>{TOOL_LINKS.map(([path, label]) => <li key={path}><Link to={path}>{label}</Link></li>)}</ul>
          <ul>{ARCHIVE_LINKS.map(([path, label]) => <li key={path}><Link to={path}>{label}</Link></li>)}</ul>
        </div>
      </section>
    </div>
  );
}
