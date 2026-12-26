import { ArrowLeft, ArrowRight } from 'lucide-react';
import { useEffect, useMemo, useState, type CSSProperties } from 'react';
import { Link, useParams } from 'react-router-dom';
import { resolveReadingStatus } from '../../domain/reading/readingStateEngine.ts';
import type { CategoryV2, StoryFormat } from '../../domain/schemas/index.ts';
import { audioEngine } from '../../infrastructure/audioEngine.ts';
import { contentClient, type StoryV2Summary, type V2IndexBundle } from '../../infrastructure/contentClient.ts';
import { CoverImage } from '../components/CoverImage.tsx';
import { PageError, PageLoading } from '../components/PageState.tsx';
import { ReadingStatusBadge } from '../components/ReadingStatusBadge.tsx';
import { StoryCard } from '../components/StoryCard.tsx';
import { shelveCategories, shelveStories } from '../components/categoryGroups.ts';
import { formatLabelVi } from '../components/storyLabels.ts';
import { usePageTitle } from '../utils/usePageTitle.ts';
import { useReadingProgress } from '../utils/useReadingProgress.ts';
import { AnthologyCover } from './AnthologyCover.tsx';
import styles from './category.module.css';

const FORMATS: ReadonlyArray<{ id: StoryFormat; heading: string }> = [
  { id: 'quick_read', heading: 'Đọc nhanh' },
  { id: 'story', heading: 'Câu chuyện' },
  { id: 'deep_explore', heading: 'Khám phá sâu' },
];

export function CategoryPage() {
  const { slug } = useParams<{ slug: string }>();
  const [index, setIndex] = useState<V2IndexBundle>();
  const { progress, settled } = useReadingProgress();
  const [chosenFormat, setChosenFormat] = useState<{ slug?: string; format: 'all' | StoryFormat }>({ format: 'all' });
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let active = true;
    void contentClient.getV2Index().then((v2) => {
      if (active) setIndex(v2);
    }).catch(() => {
      if (active) setFailed(true);
    });
    return () => {
      active = false;
    };
  }, [attempt]);

  const category = index?.categories.find((item) => item.slug === slug || item.id === slug);
  usePageTitle(category?.title);

  const progressById = useMemo(() => new Map(progress.map((row) => [row.lessonId, row])), [progress]);
  const stories = useMemo(
    () => index && category ? index.stories.filter((story) => story.categoryId === category.id) : [],
    [index, category],
  );

  const handleListenStory = async (storyId: string) => {
    const loaded = await contentClient.getV2StoryBySlugOrId(storyId);
    if (loaded) await audioEngine.playStory(loaded.story);
  };

  if (failed) {
    return (
      <PageError message="Chưa tải được chuyên mục." onRetry={() => {
        setFailed(false);
        setAttempt((n) => n + 1);
      }} />
    );
  }
  if (!index || !settled) return <PageLoading label="Đang tải chuyên mục..." />;

  if (!category) {
    return (
      <div className="page-state">
        <h1 className="page-title">Không tìm thấy chuyên mục</h1>
        <p>Đường dẫn này có thể đã gõ nhầm.</p>
        <Link to="/explore" className="btn">Xem {index.categories.length} chuyên mục</Link>
      </div>
    );
  }

  const format = chosenFormat.slug === slug ? chosenFormat.format : 'all';
  const isRead = (story: StoryV2Summary) => resolveReadingStatus(progressById.get(story.id)) === 'read';
  const readCount = stories.filter(isRead).length;
  const formats = FORMATS.filter(({ id }) => stories.some((story) => story.format === id));

  // Open on an illustrated story the reader has not finished, longest first.
  const opener = format !== 'all' ? undefined : [...stories].sort((a, b) =>
    Number(isRead(a)) - Number(isRead(b))
    || Number(Boolean(b.heroAsset)) - Number(Boolean(a.heroAsset))
    || b.readingMinutes - a.readingMinutes)[0];
  const listed = stories.filter((story) => story !== opener && (format === 'all' || story.format === format));
  const longReads = listed.filter((story) => story.format !== 'quick_read');
  const quickReads = listed.filter((story) => story.format === 'quick_read');
  // The larger group takes the wide column.
  const [main, side] = longReads.length >= quickReads.length ? [longReads, quickReads] : [quickReads, longReads];

  // A large category with editor-made themes shows them as shelves, each story with its cover.
  const themed = format === 'all' && category.themes?.length
    ? shelveStories(category.themes, stories.filter((story) => story !== opener))
    : null;

  const anthologyIds = new Set(stories.flatMap((story) => story.anthologyIds));
  const anthologies = index.anthologies.filter((anthology) => anthologyIds.has(anthology.id));
  const shelf = shelveCategories(index.categories).flatMap((group) => group.categories);
  const place = shelf.indexOf(category);
  const previous = shelf[(place - 1 + shelf.length) % shelf.length];
  const next = shelf[(place + 1) % shelf.length];

  return (
    <div className={styles.page} data-tone={category.id}>
      <header className={`full-bleed cloth ${styles.cover}`} data-cloth>
        <nav className="crumbs" aria-label="Vị trí">
          <Link to="/explore">Khám phá</Link>
          <span aria-current="page">{category.shortLabel}</span>
        </nav>
        <h1>{category.title}</h1>
        <p className="story-dek">{category.description}</p>
        <p className="cloth-soft">
          {stories.length} bài{readCount > 0 ? `, bạn đã đọc ${readCount}` : ''}
        </p>
      </header>

      {formats.length > 1 && (
        <div className={styles.filters} role="group" aria-label="Lọc theo định dạng">
          <button type="button" className="chip" aria-pressed={format === 'all'} onClick={() => setChosenFormat({ slug, format: 'all' })}>
            Tất cả
          </button>
          {formats.map(({ id, heading }) => (
            <button key={id} type="button" className="chip" aria-pressed={format === id} onClick={() => setChosenFormat({ slug, format: id })}>
              {heading}
            </button>
          ))}
        </div>
      )}

      {opener && (
        <article
          className={`story-card ${styles.opener}`}
          style={{ '--ratio': opener.heroAsset ? opener.heroAsset.width / opener.heroAsset.height : 1 } as CSSProperties}
        >
          <div className={styles.openerCopy}>
            <p className="story-meta-line">
              <span>{formatLabelVi(opener.format)}</span>
              <span>{opener.readingMinutes} phút</span>
              <ReadingStatusBadge progress={progressById.get(opener.id)} compact />
            </p>
            <h2 className="story-card-title"><Link to={`/story/${opener.slug}`}>{opener.title}</Link></h2>
            <p className="story-dek">{opener.dek}</p>
          </div>
          {opener.heroAsset && (
            <CoverImage asset={opener.heroAsset} lead sizes="(min-width: 1140px) 600px, (min-width: 768px) 50vw, calc(100vw - 2rem)" />
          )}
        </article>
      )}

      {themed && (
        <>
          <nav className={styles.themeNav} aria-label="Các nhóm chủ đề">
            {themed.map((shelf) => (
              <a key={shelf.id} href={`#chu-de-${shelf.id}`}>
                {shelf.title} <span>{shelf.stories.length}</span>
              </a>
            ))}
            {category.mapId && <Link to={`/maps?id=${category.mapId}`}>Xem trên bản đồ</Link>}
          </nav>
          {themed.map((shelf) => (
            <section key={shelf.id} id={`chu-de-${shelf.id}`} className={styles.themeShelf} aria-labelledby={`chu-de-${shelf.id}-title`}>
              <h2 className="section-title" id={`chu-de-${shelf.id}-title`}>{shelf.title}</h2>
              <div className={styles.themeGrid}>
                {shelf.stories.map((story) => (
                  <StoryCard
                    key={story.id}
                    story={story}
                    progress={progressById.get(story.id)}
                    showDek={false}
                    onListen={(id) => void handleListenStory(id)}
                  />
                ))}
              </div>
            </section>
          ))}
        </>
      )}

      {themed ? (
        anthologies.length > 0 && <AnthologyList anthologies={anthologies} />
      ) : (
      <div className={styles.body}>
        {main.length > 0 && (
          <section className={styles.section} aria-labelledby="category-main">
            <h2 className="section-title" id="category-main">{listHeading(main)}</h2>
            <div>
              {main.map((story) => (
                <StoryCard
                  key={story.id}
                  story={story}
                  progress={progressById.get(story.id)}
                  showFormat={main.some((other) => other.format !== story.format)}
                  onListen={(id) => void handleListenStory(id)}
                />
              ))}
            </div>
          </section>
        )}

        <div className={styles.aside}>
          {side.length > 0 && (
            <section className={styles.section} aria-labelledby="category-side">
              <h2 className="section-title" id="category-side">{listHeading(side)}</h2>
              <div className={styles.sideList}>
                {side.map((story) => (
                  <StoryCard key={story.id} story={{ ...story, heroAsset: undefined }} progress={progressById.get(story.id)} showDek={false} showFormat={false} />
                ))}
              </div>
            </section>
          )}

          {anthologies.length > 0 && <AnthologyList anthologies={anthologies} />}
        </div>
      </div>
      )}

      {previous && next && (
        <nav className={styles.neighbours} aria-label="Chuyên mục bên cạnh">
          <Neighbour category={previous} direction="previous" />
          <Neighbour category={next} direction="next" />
        </nav>
      )}
    </div>
  );
}

function AnthologyList({ anthologies }: { anthologies: V2IndexBundle['anthologies'] }) {
  return (
    <section className={styles.section} aria-labelledby="category-books">
      <h2 className="section-title" id="category-books">Trong tuyển tập</h2>
      <ul className={styles.books}>
        {anthologies.map((anthology) => (
          <li key={anthology.id}>
            <Link to={`/anthology/${anthology.slug}`}>
              <AnthologyCover book={anthology} />
              <div>
                <strong>{anthology.title}</strong>
                <span>{anthology.storyIds.length} chương, {anthology.estimatedMinutes} phút</span>
              </div>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

/** Names the format when a list holds only one. */
function listHeading(stories: readonly StoryV2Summary[]): string {
  const first = stories[0]?.format;
  return (stories.every((story) => story.format === first) && FORMATS.find(({ id }) => id === first)?.heading) || 'Các bài khác';
}

function Neighbour({ category, direction }: { category: CategoryV2; direction: 'previous' | 'next' }) {
  return (
    <Link to={`/category/${category.slug}`} className="cloth" data-cloth data-tone={category.id}>
      {direction === 'previous' && <ArrowLeft size={18} aria-hidden="true" />}
      <span>{category.title}</span>
      {direction === 'next' && <ArrowRight size={18} aria-hidden="true" />}
    </Link>
  );
}
