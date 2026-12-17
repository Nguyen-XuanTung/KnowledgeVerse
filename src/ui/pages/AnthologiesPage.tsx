import { Link } from 'react-router-dom';
import { anthologyProgress } from '../../domain/reading/anthologyProgress.ts';
import { AnthologyCover } from './AnthologyCover.tsx';
import { useAnthologyIndex } from './useAnthologyIndex.ts';
import styles from './anthology.module.css';

export function AnthologiesPage() {
  const { index, progress, failed, retry } = useAnthologyIndex();
  if (failed) {
    return (
      <div className="surface-panel">
        <p role="alert">Chưa tải được danh sách tuyển tập.</p>
        <button type="button" className="btn" onClick={retry}>Thử lại</button>
      </div>
    );
  }
  if (!index || !progress) return <div role="status">Đang tải tuyển tập…</div>;

  const books = [...index.anthologies].sort((a, b) =>
    Number(b.edition === '3.0') - Number(a.edition === '3.0') || a.id.localeCompare(b.id),
  );

  return (
    <>
      <h1 className="page-title">Tuyển tập</h1>
      {books.length === 0 && <p>Chưa có tuyển tập nào.</p>}
      <div className={styles.shelf}>
        {books.map((book) => {
          const { completed, resume, chapterIndex } = anthologyProgress(book.storyIds, progress);
          return (
            <Link key={book.id} to={`/anthology/${book.slug}`} className={`anthology-card ${styles.book}`}>
              <AnthologyCover book={book} />
              <div>
                <h2>{book.title}</h2>
                <p className={styles.meta}>{book.storyIds.length} chương · {book.estimatedMinutes} phút</p>
                {resume || completed ? (
                  <p className={styles.progress}>
                    {resume ? `Đang đọc chương ${chapterIndex + 1}` : `Đã đọc ${completed}/${book.storyIds.length} chương`}
                  </p>
                ) : (
                  <p className={styles.description}>{book.subtitle}</p>
                )}
              </div>
            </Link>
          );
        })}
      </div>
    </>
  );
}
