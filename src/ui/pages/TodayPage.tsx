import { ArrowRight, BookOpen, Headphones, Shuffle } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { resolveReadingStatus } from '../../domain/reading/readingStateEngine.ts';
import { pickSurpriseStory } from '../../domain/recommendation/discoveryEngine.ts';
import type { CategoryV2, LessonProgress, StoryFormat } from '../../domain/schemas/index.ts';
import { audioEngine } from '../../infrastructure/audioEngine.ts';
import { contentClient, type AnthologyV2WithCover, type LightweightAssetThumb, type StoryV2Summary } from '../../infrastructure/contentClient.ts';
import { ensureDefaultLocalState, kvDb } from '../../infrastructure/db.ts';
import { ReadingStatusBadge } from '../components/ReadingStatusBadge.tsx';
import { formatLabelVi } from '../components/storyLabels.ts';
import styles from './discovery.module.css';
import coverManifest from './today-covers.json';

const responsiveCovers: Record<string, string> = coverManifest;
const coverSizes = {
  lead: '(min-width: 1140px) 538px, (min-width: 860px) calc(52vw - 3rem), calc(100vw - 2rem)',
  story: '(min-width: 1140px) 352px, 32vw',
  book: '100px',
};

const SURPRISE_FORMATS = [
  { id: 'all', label: 'Mọi định dạng' },
  { id: 'quick_read', label: 'Đọc nhanh' },
  { id: 'story', label: 'Câu chuyện' },
  { id: 'deep_explore', label: 'Khám phá sâu' },
] as const;

function dailyHash(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function selectAcrossCategories(stories: StoryV2Summary[], limit: number): StoryV2Summary[] {
  const categories = new Set<string>();
  const firstPass = stories.filter((story) => {
    if (categories.has(story.categoryId)) return false;
    categories.add(story.categoryId);
    return true;
  });
  if (firstPass.length >= limit) return firstPass.slice(0, limit);
  const firstIds = new Set(firstPass.map((story) => story.id));
  return [...firstPass, ...stories.filter((story) => !firstIds.has(story.id))].slice(0, limit);
}

function TodayCover({ asset, kind }: { asset: LightweightAssetThumb; kind: keyof typeof coverSizes }) {
  const lead = kind === 'lead';
  const image = useRef<HTMLImageElement>(null);
  const [nearby, setNearby] = useState(() => lead || typeof IntersectionObserver === 'undefined');
  const [useOriginal, setUseOriginal] = useState(false);

  useEffect(() => {
    // Native lazy loading otherwise fetches the shelves during the first view.
    if (lead || !image.current || typeof IntersectionObserver === 'undefined') return;
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry?.isIntersecting) return;
      setNearby(true);
      observer.disconnect();
    }, { rootMargin: '160px 0px' });
    observer.observe(image.current);
    return () => observer.disconnect();
  }, [lead]);

  const srcSet = nearby && !useOriginal ? responsiveCovers[asset.localPath] : undefined;
  return (
    <img
      ref={image}
      className={lead ? `magazine-hero-cover ${styles.leadImage}` : undefined}
      src={nearby ? asset.localPath : undefined}
      srcSet={srcSet}
      sizes={srcSet ? coverSizes[kind] : undefined}
      alt={lead ? asset.altVi : ''}
      width={asset.width}
      height={asset.height}
      decoding="async"
      loading={lead ? 'eager' : 'lazy'}
      fetchPriority={lead ? 'high' : 'low'}
      onError={srcSet ? () => setUseOriginal(true) : undefined}
    />
  );
}

export function TodayPage() {
  const [categories, setCategories] = useState<CategoryV2[]>([]);
  const [stories, setStories] = useState<StoryV2Summary[]>([]);
  const [anthologies, setAnthologies] = useState<AnthologyV2WithCover[]>([]);
  const [progress, setProgress] = useState<LessonProgress[]>([]);
  const [surpriseFormat, setSurpriseFormat] = useState<'all' | StoryFormat>('all');
  const [surpriseSeedCount, setSurpriseSeedCount] = useState(0);
  const [recentSurpriseIds, setRecentSurpriseIds] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadFailed, setLoadFailed] = useState(false);
  const [loadAttempt, setLoadAttempt] = useState(0);

  useEffect(() => {
    let active = true;
    void Promise.all([
      contentClient.getV2Index(),
      ensureDefaultLocalState().then(() => kvDb.progress.toArray()).catch(() => []),
    ]).then(([v2, progRows]) => {
      if (!active) return;
      setCategories(v2.categories);
      setStories(v2.stories);
      setAnthologies(v2.anthologies);
      setProgress(progRows);
    }).catch(() => {
      if (active) setLoadFailed(true);
    }).finally(() => {
      if (active) setLoading(false);
    });
    return () => {
      active = false;
    };
  }, [loadAttempt]);

  const today = new Date().toISOString().slice(0, 10);
  const categoryById = useMemo(() => new Map<string, CategoryV2>(categories.map((category) => [category.id, category])), [categories]);
  const progressById = useMemo(() => new Map(progress.map((row) => [row.lessonId, row])), [progress]);

  const readStoryIds = useMemo(
    () => new Set(progress.filter((row) => resolveReadingStatus(row) === 'read').map((row) => row.lessonId)),
    [progress],
  );

  const resumeStory = useMemo(() => {
    const storyById = new Map(stories.map((story) => [story.id, story]));
    const latest = progress
      .filter((row) => storyById.has(row.lessonId) && resolveReadingStatus(row) === 'in_progress')
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))[0];
    return latest ? storyById.get(latest.lessonId) : undefined;
  }, [progress, stories]);

  const heroStory = useMemo(() => {
    const illustrated = stories.filter((story) => story.edition === '3.0' && story.heroAsset && story.format !== 'quick_read');
    const longReads = stories.filter((story) => story.format !== 'quick_read');
    const candidates = illustrated.length ? illustrated : longReads.length ? longReads : stories;
    const fresh = candidates.filter((story) => story.id !== resumeStory?.id);
    return pickSurpriseStory({
      stories: fresh.length ? fresh : candidates,
      recentStoryIds: [],
      readStoryIds,
      seed: `hero:${today}`,
    }).story;
  }, [stories, resumeStory, readStoryIds, today]);

  const [quickReads, illustratedStories] = useMemo(() => {
    const ranked = stories
      .filter((story) => story.id !== heroStory?.id && story.id !== resumeStory?.id)
      .sort((a, b) =>
        Number(readStoryIds.has(a.id)) - Number(readStoryIds.has(b.id))
        || dailyHash(`${today}:${a.id}`) - dailyHash(`${today}:${b.id}`),
      );
    const quick = selectAcrossCategories(ranked.filter((story) => story.format === 'quick_read'), 4);
    const illustrated = selectAcrossCategories(
      ranked.filter((story) => story.edition === '3.0' && story.heroAsset && story.format !== 'quick_read'),
      3,
    );
    return [quick, illustrated];
  }, [stories, heroStory, resumeStory, readStoryIds, today]);

  const surprisePick = useMemo(
    () => pickSurpriseStory({
      stories,
      recentStoryIds: [
        ...[heroStory?.id, resumeStory?.id].filter((id) => id !== undefined),
        ...recentSurpriseIds,
      ],
      readStoryIds,
      format: surpriseFormat,
      seed: `surprise:${today}:${surpriseFormat}:${surpriseSeedCount}`,
    }).story,
    [stories, heroStory, resumeStory, recentSurpriseIds, readStoryIds, surpriseFormat, today, surpriseSeedCount],
  );

  const selectedAnthologies = useMemo(
    () => [...anthologies].sort((a, b) =>
      Number(b.edition === '3.0') - Number(a.edition === '3.0') || a.id.localeCompare(b.id),
    ).slice(0, 3),
    [anthologies],
  );

  const handleListenStory = async (storyId: string) => {
    const loaded = await contentClient.getV2StoryBySlugOrId(storyId);
    if (loaded) await audioEngine.playStory(loaded.story);
  };

  if (loading) {
    return <div className="surface-panel" role="status">Đang tải bài viết hôm nay...</div>;
  }

  if (loadFailed) {
    return (
      <div className="surface-panel">
        <p role="alert">Chưa tải được bài viết hôm nay.</p>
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

  const heroCategory = heroStory ? categoryById.get(heroStory.categoryId) : undefined;

  return (
    <div className={styles.page}>
      <header className={styles.masthead}>
        <div className={styles.inlineHeading}>
          <p className={styles.kicker}>Ấn bản hôm nay</p>
          <Link className={styles.textLink} to="/explore">
            Xem mục lục <ArrowRight size={16} aria-hidden="true" />
          </Link>
        </div>
        <h1 className={styles.pageTitle}>Mỗi ngày, hiểu thêm một chút về thế giới.</h1>
      </header>

      {resumeStory && (
        <section className={styles.resume} aria-labelledby="today-resume">
          <h2 id="today-resume" className={styles.kicker}>Đọc tiếp</h2>
          <Link className={styles.resumeTitle} to={`/story/${resumeStory.slug}?resume=1`}>
            {resumeStory.title}
          </Link>
          <ReadingStatusBadge progress={progressById.get(resumeStory.id)} compact />
          <Link className={styles.textLink} to="/library">Mở Thư viện <ArrowRight size={16} aria-hidden="true" /></Link>
        </section>
      )}

      {heroStory && (
        <section
          aria-labelledby="today-lead"
          className={heroStory.heroAsset ? `${styles.lead} ${styles.leadIllustrated}` : styles.lead}
        >
          <div className={styles.leadHead}>
            <div className={styles.meta}>
              {heroCategory && <Link to={`/category/${heroCategory.slug}`}>{heroCategory.shortLabel}</Link>}
              <span>{formatLabelVi(heroStory.format)}</span>
              <span>{heroStory.readingMinutes} phút đọc</span>
            </div>
            <h2 id="today-lead" className={styles.leadTitle}>
              <Link to={`/story/${heroStory.slug}`}>{heroStory.title}</Link>
            </h2>
          </div>
          {heroStory.heroAsset && (
            <TodayCover key={heroStory.heroAsset.localPath} kind="lead" asset={heroStory.heroAsset} />
          )}
          <div className={styles.leadBody}>
            <p>{heroStory.dek}</p>
            <div className={styles.actions}>
              <Link to={`/story/${heroStory.slug}`} className="btn btn-primary">
                <BookOpen size={17} aria-hidden="true" />
                Đọc ngay
              </Link>
              <button type="button" className="btn" onClick={() => void handleListenStory(heroStory.id)}>
                <Headphones size={17} aria-hidden="true" />
                Nghe bài viết
              </button>
            </div>
          </div>
        </section>
      )}

      {(quickReads.length > 0 || stories.length > 0) && (
        <div className={styles.readingDesk}>
          {quickReads.length > 0 && (
            <section aria-labelledby="today-quick">
              <header className={styles.inlineHeading}>
                <h2 id="today-quick" className={styles.sectionTitle}>Đọc nhanh</h2>
                <Link className={styles.textLink} to="/explore?format=quick_read">
                  Tất cả bài đọc nhanh <ArrowRight size={16} aria-hidden="true" />
                </Link>
              </header>
              <ul className={styles.lineList}>
                {quickReads.map((story) => (
                  <li key={story.id} className={styles.quickRow}>
                    <div>
                      <Link className={styles.listTitle} to={`/story/${story.slug}`}>{story.title}</Link>
                      <p className={styles.meta}>
                        {categoryById.get(story.categoryId)?.shortLabel} · {story.readingMinutes} phút{readStoryIds.has(story.id) ? ' · Đã đọc' : ''}
                      </p>
                    </div>
                    <button
                      type="button"
                      className="btn btn-ghost"
                      aria-label={`Nghe bài: ${story.title}`}
                      onClick={() => void handleListenStory(story.id)}
                    >
                      <Headphones size={18} aria-hidden="true" />
                    </button>
                  </li>
                ))}
              </ul>
            </section>
          )}
          {stories.length > 0 && (
            <section className={styles.surprise} aria-labelledby="today-surprise">
              <h2 id="today-surprise" className={styles.sectionTitle}>Một bài bất ngờ</h2>
              <div className={`chip-row ${styles.chips}`} role="group" aria-label="Định dạng bài gợi ý">
                {SURPRISE_FORMATS.map((choice) => (
                  <button
                    key={choice.id}
                    type="button"
                    className="chip"
                    aria-pressed={surpriseFormat === choice.id}
                    onClick={() => setSurpriseFormat(choice.id)}
                  >
                    {choice.label}
                  </button>
                ))}
              </div>
              <div aria-live="polite">
                {surprisePick ? (
                  <>
                    <Link className={styles.surpriseTitle} to={`/story/${surprisePick.slug}`}>{surprisePick.title}</Link>
                    <p className={styles.meta}>
                      {formatLabelVi(surprisePick.format)} · {surprisePick.readingMinutes} phút đọc
                    </p>
                  </>
                ) : <p className={styles.meta}>Chưa có bài thuộc định dạng này.</p>}
              </div>
              <div>
                <button type="button" className="btn" disabled={!surprisePick} onClick={() => {
                  if (surprisePick) setRecentSurpriseIds((prev) => [surprisePick.id, ...prev].slice(0, 12));
                  setSurpriseSeedCount((count) => count + 1);
                }}>
                  <Shuffle size={17} aria-hidden="true" />
                  Ngẫu nhiên thú vị
                </button>
              </div>
            </section>
          )}
        </div>
      )}

      {illustratedStories.length > 0 && (
        <section className={styles.shelf} aria-labelledby="today-illustrated">
          <header className={styles.inlineHeading}>
            <h2 id="today-illustrated" className={styles.sectionTitle}>Chuyện kể bằng hình</h2>
            <Link className={styles.textLink} to="/explore?edition=3.0">
              Xem ấn phẩm 3.0 <ArrowRight size={16} aria-hidden="true" />
            </Link>
          </header>
          <div className={styles.shelfGrid}>
            {illustratedStories.map((story) => (
              <article key={story.id}>
                <Link className={styles.coverLink} to={`/story/${story.slug}`}>
                  {story.heroAsset && (
                    <TodayCover kind="story" asset={story.heroAsset} />
                  )}
                  <div className={styles.shelfCopy}>
                    <p className={styles.meta}>
                      {categoryById.get(story.categoryId)?.shortLabel} · {story.readingMinutes} phút{readStoryIds.has(story.id) ? ' · Đã đọc' : ''}
                    </p>
                    <h3>{story.title}</h3>
                  </div>
                </Link>
                <button
                  type="button"
                  className="btn btn-ghost"
                  aria-label={`Nghe bài: ${story.title}`}
                  onClick={() => void handleListenStory(story.id)}
                >
                  <Headphones size={17} aria-hidden="true" /> Nghe
                </button>
              </article>
            ))}
          </div>
        </section>
      )}

      {selectedAnthologies.length > 0 && (
        <section className={styles.shelf} aria-labelledby="today-anthologies">
          <header className={styles.inlineHeading}>
            <h2 id="today-anthologies" className={styles.sectionTitle}>Đọc theo tuyển tập</h2>
            <Link className={styles.textLink} to="/anthologies">
              Tất cả tuyển tập <ArrowRight size={16} aria-hidden="true" />
            </Link>
          </header>
          <div className={styles.shelfGrid}>
            {selectedAnthologies.map((anthology) => (
              <Link key={anthology.id} to={`/anthology/${anthology.slug}`} className={styles.bookLink}>
                {anthology.heroAsset && (
                  <TodayCover kind="book" asset={anthology.heroAsset} />
                )}
                <div className={styles.shelfCopy}>
                  <p className={styles.meta}>{anthology.storyIds.length} chương · {anthology.estimatedMinutes} phút</p>
                  <h3>{anthology.title}</h3>
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}

      {categories.length > 0 && (
        <nav className={styles.shelf} aria-labelledby="today-categories">
          <header className={styles.inlineHeading}>
            <h2 id="today-categories" className={styles.sectionTitle}>Đọc theo chuyên mục</h2>
            <Link className={styles.textLink} to="/explore">
              Xem {categories.length} chuyên mục <ArrowRight size={16} aria-hidden="true" />
            </Link>
          </header>
          <ul className={styles.categoryLinks}>
            {categories.slice(0, 6).map((category) => (
              <li key={category.id}>
                <Link className={styles.textLink} to={`/category/${category.slug}`}>{category.title}</Link>
              </li>
            ))}
          </ul>
        </nav>
      )}
    </div>
  );
}
