import { ArrowRight, BookOpen, Headphones, Shuffle } from 'lucide-react';
import { useEffect, useMemo, useState, type CSSProperties } from 'react';
import { Link } from 'react-router-dom';
import { resolveReadingStatus } from '../../domain/reading/readingStateEngine.ts';
import { pickSurpriseStory } from '../../domain/recommendation/discoveryEngine.ts';
import type { CategoryV2, StoryFormat } from '../../domain/schemas/index.ts';
import { audioEngine } from '../../infrastructure/audioEngine.ts';
import { contentClient, type AnthologyV2WithCover, type StoryV2Summary } from '../../infrastructure/contentClient.ts';
import { CategoryShelf } from '../components/CategoryShelf.tsx';
import { CoverImage } from '../components/CoverImage.tsx';
import { PageError, PageLoading } from '../components/PageState.tsx';
import { ReadingStatusBadge } from '../components/ReadingStatusBadge.tsx';
import { shelveCategories } from '../components/categoryGroups.ts';
import { countByCategory } from '../components/categoryCounts.ts';
import { formatLabelVi } from '../components/storyLabels.ts';
import { dailyHash, todayKey } from '../utils/dailyOrder.ts';
import { usePageTitle } from '../utils/usePageTitle.ts';
import { useReadingProgress } from '../utils/useReadingProgress.ts';
import { AnthologyCover } from './AnthologyCover.tsx';
import styles from './today.module.css';

const SURPRISE_FORMATS = [
  { id: 'all', label: 'Mọi định dạng' },
  { id: 'quick_read', label: 'Đọc nhanh' },
  { id: 'story', label: 'Câu chuyện' },
  { id: 'deep_explore', label: 'Khám phá sâu' },
] as const;

const TODAY_LABEL = new Intl.DateTimeFormat('vi-VN', { weekday: 'long', day: 'numeric', month: 'long' });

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

export function TodayPage() {
  const [categories, setCategories] = useState<CategoryV2[]>([]);
  const [stories, setStories] = useState<StoryV2Summary[]>([]);
  const [anthologies, setAnthologies] = useState<AnthologyV2WithCover[]>([]);
  const { progress, settled } = useReadingProgress();
  const [surpriseFormat, setSurpriseFormat] = useState<'all' | StoryFormat>('all');
  const [surpriseSeedCount, setSurpriseSeedCount] = useState(0);
  const [recentSurpriseIds, setRecentSurpriseIds] = useState<string[]>([]);
  const [indexLoading, setIndexLoading] = useState(true);
  const loading = indexLoading || !settled;
  const [loadFailed, setLoadFailed] = useState(false);
  const [loadAttempt, setLoadAttempt] = useState(0);
  usePageTitle('Hôm nay');

  useEffect(() => {
    let active = true;
    void contentClient.getV2Index().then((v2) => {
      if (!active) return;
      setCategories(v2.categories);
      setStories(v2.stories);
      setAnthologies(v2.anthologies);
    }).catch(() => {
      if (active) setLoadFailed(true);
    }).finally(() => {
      if (active) setIndexLoading(false);
    });
    return () => {
      active = false;
    };
  }, [loadAttempt]);

  const today = todayKey();
  const categoryById = useMemo(() => new Map<string, CategoryV2>(categories.map((category) => [category.id, category])), [categories]);
  const progressById = useMemo(() => new Map(progress.map((row) => [row.lessonId, row])), [progress]);
  const shelf = useMemo(() => shelveCategories(categories).flatMap((group) => group.categories), [categories]);
  const counts = useMemo(() => countByCategory(stories, progressById), [stories, progressById]);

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
    // The widest picture leads the spread, so nothing important is cropped away.
    const widest = [...illustrated].sort((a, b) => ratio(b) - ratio(a))[0];
    return [quick, widest ? [widest, ...illustrated.filter((story) => story !== widest)] : illustrated];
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

  // Only a reader with some history can meet a category that is new to them.
  const visitedCategoryIds = useMemo(
    () => new Set(stories.filter((story) => progressById.has(story.id)).map((story) => story.categoryId)),
    [stories, progressById],
  );
  const surpriseIsNewGround = surprisePick && visitedCategoryIds.size > 0 && !visitedCategoryIds.has(surprisePick.categoryId);

  const selectedAnthologies = useMemo(
    () => [...anthologies].sort((a, b) =>
      Number(b.edition === '3.0') - Number(a.edition === '3.0') || a.id.localeCompare(b.id),
    ).slice(0, 5),
    [anthologies],
  );

  const handleListenStory = async (storyId: string) => {
    const loaded = await contentClient.getV2StoryBySlugOrId(storyId);
    if (loaded) await audioEngine.playStory(loaded.story);
  };

  if (loading) return <PageLoading label="Đang tải bài viết hôm nay..." />;

  if (loadFailed) {
    return (
      <PageError message="Chưa tải được bài viết hôm nay." onRetry={() => {
        setLoadFailed(false);
        setIndexLoading(true);
        setLoadAttempt((attempt) => attempt + 1);
      }} />
    );
  }

  const heroCategory = heroStory ? categoryById.get(heroStory.categoryId) : undefined;
  const surpriseCategory = surprisePick ? categoryById.get(surprisePick.categoryId) : undefined;

  return (
    <div className={styles.page}>
      <div className={styles.opening}>
        <header className={styles.masthead}>
          <h1>Mỗi ngày, hiểu thêm một chút về thế giới.</h1>
          <p>{TODAY_LABEL.format(new Date())}</p>
        </header>

        {resumeStory && (
          <section className={styles.resume} aria-labelledby="today-resume">
            <h2 id="today-resume">Đọc tiếp</h2>
            <Link className={styles.resumeTitle} to={`/story/${resumeStory.slug}?resume=1`}>{resumeStory.title}</Link>
            <ReadingStatusBadge progress={progressById.get(resumeStory.id)} compact />
            <Link className={`quiet-link ${styles.resumeShelf}`} to="/library">Mở Thư viện <ArrowRight size={16} aria-hidden="true" /></Link>
          </section>
        )}

        {heroStory && (
          <section
            aria-labelledby="today-lead"
            className={`full-bleed cloth ${styles.lead}`}
            data-cloth
            data-tone={heroStory.categoryId}
          >
            {heroStory.heroAsset && (
              <Link
                to={`/story/${heroStory.slug}`}
                className={styles.leadPicture}
                tabIndex={-1}
                aria-hidden="true"
                style={{ '--ratio': ratio(heroStory) } as CSSProperties}
              >
                <CoverImage
                  key={heroStory.heroAsset.localPath}
                  lead
                  className="magazine-hero-cover"
                  asset={heroStory.heroAsset}
                  sizes="(min-width: 1140px) 600px, (min-width: 768px) 50vw, calc(100vw - 2rem)"
                />
              </Link>
            )}
            <div className={styles.leadCopy}>
              <p className="story-meta-line cloth-soft">
                {heroCategory && <Link to={`/category/${heroCategory.slug}`}>{heroCategory.title}</Link>}
                <span>{formatLabelVi(heroStory.format)}, {heroStory.readingMinutes} phút</span>
              </p>
              <h2 id="today-lead"><Link to={`/story/${heroStory.slug}`}>{heroStory.title}</Link></h2>
              <p className="story-dek">{heroStory.dek}</p>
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
      </div>

      {stories.length > 0 && (
        <div className={styles.desk}>
          {quickReads.length > 0 && (
            <section aria-labelledby="today-quick">
              <header className="section-head">
                <h2 id="today-quick" className="section-title">Đọc nhanh</h2>
                <Link className="quiet-link" to="/explore?format=quick_read">
                  Tất cả bài đọc nhanh <ArrowRight size={16} aria-hidden="true" />
                </Link>
              </header>
              <ul className={styles.quickList}>
                {quickReads.map((story) => (
                  <li key={story.id} data-tone={story.categoryId}>
                    <p className="story-meta-line">
                      <span className="tone-label">{categoryById.get(story.categoryId)?.shortLabel}</span>
                      <span>{story.readingMinutes} phút</span>
                      {readStoryIds.has(story.id) && <span>Đã đọc</span>}
                    </p>
                    <Link className={styles.quickTitle} to={`/story/${story.slug}`}>{story.title}</Link>
                  </li>
                ))}
              </ul>
            </section>
          )}

          <section className={styles.surprise} aria-labelledby="today-surprise">
            <h2 id="today-surprise" className="section-title">Một bài bất ngờ</h2>
            <div aria-live="polite">
              {surprisePick ? (
                <Link
                  key={surprisePick.id}
                  className={`cloth ${styles.surpriseBook}`}
                  data-cloth
                  data-tone={surprisePick.categoryId}
                  to={`/story/${surprisePick.slug}`}
                >
                  <span className={styles.surpriseTitle}>{surprisePick.title}</span>
                  <span className="cloth-soft">
                    {surpriseCategory?.shortLabel}, {surprisePick.readingMinutes} phút đọc
                    {surpriseIsNewGround ? '. Chuyên mục bạn chưa ghé.' : ''}
                  </span>
                </Link>
              ) : <p>Chưa có bài thuộc định dạng này.</p>}
            </div>
            <button type="button" className="btn" disabled={!surprisePick} onClick={() => {
              if (surprisePick) setRecentSurpriseIds((prev) => [surprisePick.id, ...prev].slice(0, 12));
              setSurpriseSeedCount((count) => count + 1);
            }}>
              <Shuffle size={17} aria-hidden="true" />
              Ngẫu nhiên thú vị
            </button>
            <div className={styles.formats} role="group" aria-label="Định dạng bài gợi ý">
              {SURPRISE_FORMATS.map((choice) => (
                <button
                  key={choice.id}
                  type="button"
                  aria-pressed={surpriseFormat === choice.id}
                  onClick={() => setSurpriseFormat(choice.id)}
                >
                  {choice.label}
                </button>
              ))}
            </div>
          </section>
        </div>
      )}

      {shelf.length > 0 && (
        <nav className={styles.section} aria-labelledby="today-categories">
          <header className="section-head">
            <h2 id="today-categories" className="section-title">Chọn một chuyên mục</h2>
            <Link className="quiet-link" to="/explore">
              Xem {categories.length} chuyên mục <ArrowRight size={16} aria-hidden="true" />
            </Link>
          </header>
          <CategoryShelf categories={shelf} counts={counts} initialId={heroStory?.categoryId} />
        </nav>
      )}

      {illustratedStories.length > 0 && (
        <section className={styles.section} aria-labelledby="today-illustrated">
          <header className="section-head">
            <h2 id="today-illustrated" className="section-title">Chuyện kể bằng hình</h2>
            <Link className="quiet-link" to="/explore?edition=3.0">
              Xem ấn phẩm 3.0 <ArrowRight size={16} aria-hidden="true" />
            </Link>
          </header>
          <div className={styles.pictures}>
            {illustratedStories.map((story, index) => (
              <article key={story.id} data-tone={story.categoryId}>
                <Link to={`/story/${story.slug}`}>
                  {story.heroAsset && (
                    <CoverImage
                      asset={story.heroAsset}
                      sizes={index === 0 ? '(min-width: 1140px) 700px, (min-width: 768px) 58vw, calc(100vw - 2rem)' : '(min-width: 1140px) 460px, (min-width: 768px) 38vw, 40vw'}
                    />
                  )}
                  <div>
                    <p className="story-meta-line">
                      <span className="tone-label">{categoryById.get(story.categoryId)?.shortLabel}</span>
                      <span>{story.readingMinutes} phút</span>
                      {readStoryIds.has(story.id) && <span>Đã đọc</span>}
                    </p>
                    <h3>{story.title}</h3>
                    {index === 0 && <p className={styles.pictureDek}>{story.dek}</p>}
                  </div>
                </Link>
              </article>
            ))}
          </div>
        </section>
      )}

      {selectedAnthologies.length > 0 && (
        <section className={styles.section} aria-labelledby="today-anthologies">
          <header className="section-head">
            <h2 id="today-anthologies" className="section-title">Đọc theo tuyển tập</h2>
            <Link className="quiet-link" to="/anthologies">
              Tất cả tuyển tập <ArrowRight size={16} aria-hidden="true" />
            </Link>
          </header>
          <ul className={styles.books}>
            {selectedAnthologies.map((anthology) => (
              <li key={anthology.id}>
                <Link to={`/anthology/${anthology.slug}`}>
                  <AnthologyCover book={anthology} />
                  <div>
                    <h3>{anthology.title}</h3>
                    <p>{anthology.storyIds.length} chương, {anthology.estimatedMinutes} phút</p>
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}

function ratio(story: StoryV2Summary): number {
  return story.heroAsset ? story.heroAsset.width / story.heroAsset.height : 1;
}
