import { Bookmark, Check, Download, Headphones } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { anthologyProgress } from '../../domain/reading/anthologyProgress.ts';
import { resolveReadingStatus } from '../../domain/reading/readingStateEngine.ts';
import { audioEngine } from '../../infrastructure/audioEngine.ts';
import { contentClient, type AnthologyV2WithCover } from '../../infrastructure/contentClient.ts';
import { kvDb } from '../../infrastructure/db.ts';
import { downloadAnthologyOffline, isOfflinePackAvailable } from '../../infrastructure/offlineManager.ts';
import { CoverImage } from '../components/CoverImage.tsx';
import { PageError, PageLoading } from '../components/PageState.tsx';
import { usePageTitle } from '../utils/usePageTitle.ts';
import { AnthologyCover, CoverCredit } from './AnthologyCover.tsx';
import { useAnthologyIndex } from './useAnthologyIndex.ts';
import styles from './anthology.module.css';

function BookActions({ book }: { book: AnthologyV2WithCover }) {
  const [bookmarked, setBookmarked] = useState(false);
  const [storageAvailable, setStorageAvailable] = useState(false);
  const [offline, setOffline] = useState<'missing' | 'saved' | 'failed'>('missing');
  const [busy, setBusy] = useState<'audio' | 'offline' | 'bookmark' | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    void Promise.all([
      kvDb.bookmarks.get(book.id),
      kvDb.offlinePacks.get(`anthology:${book.id}`).then(isOfflinePackAvailable).catch(() => false),
    ]).then(([bookmark, available]) => {
      if (!active) return;
      setBookmarked(Boolean(bookmark));
      setOffline(available ? 'saved' : 'missing');
      setStorageAvailable(true);
    }).catch(() => {
      if (active) setStorageAvailable(false);
    });
    return () => { active = false; };
  }, [book.id]);

  async function run(action: 'audio' | 'offline' | 'bookmark') {
    if (busy) return;
    setBusy(action);
    setError('');
    try {
      if (action === 'bookmark') {
        if (bookmarked) await kvDb.bookmarks.delete(book.id);
        else await kvDb.bookmarks.put({ id: book.id, kind: 'anthology', updatedAt: new Date().toISOString() });
        setBookmarked(!bookmarked);
        return;
      }
      const stories = await Promise.all(book.storyIds.map(async (id) => {
        const loaded = await contentClient.getV2StoryBySlugOrId(id);
        if (!loaded) throw new Error('Thiếu chương trong tuyển tập.');
        return loaded.story;
      }));
      if (action === 'offline') {
        await downloadAnthologyOffline(book, stories);
        setOffline('saved');
      } else if (stories[0]) {
        await audioEngine.playStory(stories[0], { queue: stories, queueTitle: book.title });
      }
    } catch {
      if (action === 'offline') {
        setOffline('failed');
        setError('Chưa lưu đủ các chương để đọc ngoại tuyến. Hãy thử tải lại.');
      } else {
        setError(action === 'audio' ? 'Chưa thể phát cả tuyển tập. Hãy thử lại.' : 'Chưa thể thay đổi mục đã lưu.');
      }
    } finally {
      setBusy(null);
    }
  }

  return (
    <>
      <div className={styles.actions}>
        <button type="button" className="btn" disabled={!!busy} onClick={() => void run('audio')}>
          <Headphones size={17} aria-hidden="true" />
          {busy === 'audio' ? 'Đang tải các chương…' : 'Nghe cả tuyển tập'}
        </button>
        <button type="button" className="btn" disabled={!storageAvailable || !!busy}
          onClick={() => void run('bookmark')} aria-pressed={bookmarked}>
          <Bookmark size={17} aria-hidden="true" fill={bookmarked ? 'currentColor' : 'none'} />
          {bookmarked ? 'Đã lưu tuyển tập' : 'Lưu tuyển tập'}
        </button>
        <button type="button" className="btn" disabled={!storageAvailable || !!busy} onClick={() => void run('offline')}>
          {offline === 'saved' ? <Check size={17} aria-hidden="true" /> : <Download size={17} aria-hidden="true" />}
          {busy === 'offline' ? 'Đang tải…' : offline === 'failed' ? 'Tải lại'
            : offline === 'saved' ? 'Đã lưu ngoại tuyến' : 'Lưu ngoại tuyến'}
        </button>
      </div>
      {error && <p role="status">{error}</p>}
    </>
  );
}

export function AnthologyDetailPage() {
  const { slugOrId } = useParams<{ slugOrId: string }>();
  const { index, progress, failed, retry } = useAnthologyIndex();
  useEffect(() => { window.scrollTo({ top: 0, behavior: 'instant' }); }, [slugOrId]);

  const book = index?.anthologies.find((a) => a.slug === slugOrId || a.id === slugOrId);
  usePageTitle(book?.title);

  if (failed) return <PageError message="Chưa tải được mục lục tuyển tập." onRetry={retry} />;
  if (!index || !progress) return <PageLoading label="Đang tải tuyển tập..." />;

  if (!book) {
    return (
      <div className="page-state">
        <h1 className="page-title">Không tìm thấy tuyển tập</h1>
        <p>Đường dẫn này có thể đã gõ nhầm.</p>
        <Link to="/anthologies" className="btn">Xem các tuyển tập</Link>
      </div>
    );
  }

  const byId = new Map(index.stories.map((story) => [story.id, story]));
  const chapters = book.storyIds.map((id) => byId.get(id));
  const { completed, chapterIndex, resume } = anthologyProgress(book.storyIds, progress);
  const start = chapters[chapterIndex];
  const chapterUrl = (slug: string, resume: boolean) =>
    `/story/${slug}?anthology=${book.slug}${resume ? '&resume=1' : ''}`;

  return (
    <div className={styles.detail}>
      <header className={`full-bleed cloth ${styles.intro}`} data-cloth data-tone={chapters[0]?.categoryId}>
        <AnthologyCover book={book} detail sizes="(min-width: 48em) 230px, 104px" />
        <div className={styles.title}>
          <nav className="crumbs" aria-label="Vị trí"><Link to="/anthologies">Tuyển tập</Link></nav>
          <h1>{book.title}</h1>
          <p className="cloth-soft">
            {chapters.length} chương, {book.estimatedMinutes} phút{completed ? `, đã đọc ${completed}/${chapters.length}` : ''}
          </p>
        </div>
        <div className={styles.pitch}>
          <p className="story-dek">{book.subtitle}</p>
          {start && (
            <Link className="btn btn-primary" to={chapterUrl(start.slug, resume)}>
              {completed === chapters.length ? 'Đọc lại từ đầu'
                : resume || completed ? `Đọc tiếp chương ${chapterIndex + 1}` : 'Đọc từ chương 1'}
            </Link>
          )}
        </div>
      </header>

      <div className={styles.body}>
        <section aria-labelledby="chapter-list">
          <h2 id="chapter-list" className="section-title">Mục lục</h2>
          <ol className={styles.contents}>
            {chapters.map((chapter, i) => {
              if (!chapter) return <li key={book.storyIds[i]} role="status">Chưa tải được chương {i + 1}.</li>;
              const status = resolveReadingStatus(progress.get(chapter.id));
              return (
                <li key={chapter.id} data-tone={chapter.categoryId} data-read={status === 'read'}>
                  <Link to={chapterUrl(chapter.slug, status === 'in_progress')}>
                    <span className={styles.number}><span className="sr-only">Chương </span>{i + 1}</span>
                    <div>
                      <h3>{chapter.title}</h3>
                      <p className={styles.dek}>{chapter.dek}</p>
                      <p className={styles.meta}>
                        {chapter.readingMinutes} phút
                        {status !== 'unread' && (
                          <span className={styles.progress}>{status === 'read' ? 'Đã đọc' : 'Đang đọc'}</span>
                        )}
                      </p>
                    </div>
                    {chapter.heroAsset && <CoverImage asset={chapter.heroAsset} sizes="(min-width: 48em) 150px, 84px" />}
                  </Link>
                </li>
              );
            })}
          </ol>
        </section>

        <aside className={styles.about} aria-label="Về tuyển tập này">
          <BookActions key={book.id} book={book} />
          <details className={styles.preface} open>
            <summary>Lời mở đầu</summary>
            <p>{book.editorialIntro}</p>
            <CoverCredit book={book} />
          </details>
        </aside>
      </div>
    </div>
  );
}
