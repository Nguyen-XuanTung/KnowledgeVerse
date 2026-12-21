import { Link } from 'react-router-dom';
import { anthologyProgress } from '../../domain/reading/anthologyProgress.ts';
import { PageError, PageLoading } from '../components/PageState.tsx';
import { usePageTitle } from '../utils/usePageTitle.ts';
import { AnthologyCover } from './AnthologyCover.tsx';
import { useAnthologyIndex } from './useAnthologyIndex.ts';
import styles from './anthology.module.css';

export function AnthologiesPage() {
  const { index, progress, failed, retry } = useAnthologyIndex();
  usePageTitle('Tuyển tập');
  if (failed) return <PageError message="Chưa tải được danh sách tuyển tập." onRetry={retry} />;
  if (!index || !progress) return <PageLoading label="Đang tải tuyển tập..." />;

  const books = [...index.anthologies].sort((a, b) =>
    Number(b.edition === '3.0') - Number(a.edition === '3.0') || a.id.localeCompare(b.id),
  );

  return (
    <div className={styles.library}>
      <header>
        <h1 className="page-title">Tuyển tập</h1>
        <p className="page-subtitle">Những bài hợp nhau, xếp thành sách để đọc từ đầu đến cuối.</p>
      </header>
      {books.length === 0 && <p>Chưa có tuyển tập nào.</p>}
      <div className={styles.shelf}>
        {books.map((book) => {
          const { completed, resume, chapterIndex } = anthologyProgress(book.storyIds, progress);
          return (
            <Link key={book.id} to={`/anthology/${book.slug}`} className={`anthology-card ${styles.book}`}>
              <AnthologyCover book={book} sizes="(min-width: 62em) 260px, (min-width: 40em) 30vw, 96px" />
              <div>
                <h2>{book.title}</h2>
                <p className={styles.meta}>
                  {book.storyIds.length} chương, {book.estimatedMinutes} phút
                  {(resume || completed > 0) && (
                    <span className={styles.progress}>
                      {resume ? `Đang đọc chương ${chapterIndex + 1}` : `Đã đọc ${completed}/${book.storyIds.length} chương`}
                    </span>
                  )}
                </p>
                <p className={styles.description}>{book.subtitle}</p>
              </div>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
