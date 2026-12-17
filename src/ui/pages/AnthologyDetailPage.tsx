import { ArrowLeft, Bookmark, Check, Download, Headphones } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { anthologyProgress } from '../../domain/reading/anthologyProgress.ts';
import { resolveReadingStatus } from '../../domain/reading/readingStateEngine.ts';
import { audioEngine } from '../../infrastructure/audioEngine.ts';
import { contentClient, type AnthologyV2WithCover } from '../../infrastructure/contentClient.ts';
import { kvDb } from '../../infrastructure/db.ts';
import { downloadAnthologyOffline, isOfflinePackAvailable } from '../../infrastructure/offlineManager.ts';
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
        <button type="button" className="btn btn-ghost" disabled={!!busy} onClick={() => void run('audio')}>
          <Headphones size={17} aria-hidden="true" />
          {busy === 'audio' ? 'Đang tải các chương…' : 'Nghe cả tuyển tập'}
        </button>
        <button type="button" className="btn btn-ghost" disabled={!storageAvailable || !!busy}
          onClick={() => void run('bookmark')} aria-pressed={bookmarked}>
          <Bookmark size={17} aria-hidden="true" fill={bookmarked ? 'currentColor' : 'none'} />
          {bookmarked ? 'Đã lưu tuyển tập' : 'Lưu tuyển tập'}
        </button>
        <button type="button" className="btn btn-ghost" disabled={!storageAvailable || !!busy} onClick={() => void run('offline')}>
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

  if (failed) {
    return (
      <div className="surface-panel">
        <p role="alert">Chưa tải được mục lục tuyển tập.</p>
        <button type="button" className="btn" onClick={retry}>Thử lại</button>
      </div>
    );
  }
  if (!index || !progress) return <div role="status">Đang tải tuyển tập…</div>;

  const book = index.anthologies.find((a) => a.slug === slugOrId || a.id === slugOrId);
  if (!book) {
    return (
      <div className="surface-panel">
        <h1 className="page-title">Không tìm thấy tuyển tập</h1>
        <Link to="/anthologies" className="btn">Quay lại Tuyển tập</Link>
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
      <Link to="/anthologies" className={styles.back}>
        <ArrowLeft size={16} aria-hidden="true" /> Tất cả tuyển tập
      </Link>
      <header className={styles.intro}>
        <AnthologyCover book={book} detail />
        <div>
          <h1 className="page-title">{book.title}</h1>
          <p className={styles.meta}>
            {completed ? `Đã đọc ${completed}/${chapters.length} chương` : `${chapters.length} chương`} · {book.estimatedMinutes} phút
          </p>
        </div>
        <p className={styles.subtitle}>{book.subtitle}</p>
        {start && (
          <Link className="btn btn-primary" to={chapterUrl(start.slug, resume)}>
            {completed === chapters.length ? 'Đọc lại từ đầu'
              : resume || completed ? `Đọc tiếp chương ${chapterIndex + 1}` : 'Đọc từ chương 1'}
          </Link>
        )}
      </header>

      <BookActions key={book.id} book={book} />
      <details className={styles.preface}>
        <summary>Lời mở đầu</summary>
        <p>{book.editorialIntro}</p>
        <CoverCredit book={book} />
      </details>

      <section aria-labelledby="chapter-list">
        <h2 id="chapter-list" className={styles.heading}>Mục lục</h2>
        <ol className={styles.contents}>
          {chapters.map((chapter, i) => {
            if (!chapter) return <li key={book.storyIds[i]} role="status">Chưa tải được chương {i + 1}.</li>;
            const status = resolveReadingStatus(progress.get(chapter.id));
            return (
              <li key={chapter.id}>
                <Link to={chapterUrl(chapter.slug, status === 'in_progress')}>
                  <span className={styles.number}><span className="sr-only">Chương </span>{String(i + 1).padStart(2, '0')}</span>
                  <div>
                    <h3>{chapter.title}</h3>
                    <span className={styles.meta}>
                      {chapter.readingMinutes} phút
                      {status !== 'unread' && (
                        <span className={styles.progress}> · {status === 'read' ? 'Đã đọc' : 'Đang đọc'}</span>
                      )}
                    </span>
                  </div>
                </Link>
              </li>
            );
          })}
        </ol>
      </section>
    </div>
  );
}
