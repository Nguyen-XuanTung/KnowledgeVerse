import { Trash2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import type { LessonSummary } from '../../domain/recommendation/discoveryEngine.ts';
import type { LessonProgress, UserCollection, UserNote } from '../../domain/schemas/index.ts';
import { contentClient } from '../../infrastructure/contentClient.ts';
import { ensureDefaultLocalState, kvDb, type BookmarkEntry, type OfflinePackEntry } from '../../infrastructure/db.ts';
import {
  clearAllOfflinePacks,
  getStorageEstimateInfo,
  removeOfflinePack,
} from '../../infrastructure/offlineManager.ts';

export function LibraryPage() {
  const [tab, setTab] = useState<'bookmarks' | 'collections' | 'notes' | 'history' | 'offline'>('bookmarks');
  const [bookmarks, setBookmarks] = useState<BookmarkEntry[]>([]);
  const [collections, setCollections] = useState<UserCollection[]>([]);
  const [notes, setNotes] = useState<UserNote[]>([]);
  const [progress, setProgress] = useState<LessonProgress[]>([]);
  const [offlinePacks, setOfflinePacks] = useState<OfflinePackEntry[]>([]);
  const [storageEst, setStorageEst] = useState<{ usageBytes: number; quotaBytes: number }>({ usageBytes: 0, quotaBytes: 0 });
  const [lessonsById, setLessonsById] = useState<Record<string, LessonSummary>>({});
  const [newCollectionTitle, setNewCollectionTitle] = useState('');

  const reloadLocal = async () => {
    await ensureDefaultLocalState();
    const [bm, col, nt, pr, op, est] = await Promise.all([
      kvDb.bookmarks.toArray(),
      kvDb.collections.toArray(),
      kvDb.notes.toArray(),
      kvDb.progress.toArray(),
      kvDb.offlinePacks.toArray(),
      getStorageEstimateInfo(),
    ]);
    setBookmarks(bm);
    setCollections(col);
    setNotes(nt);
    setProgress(pr.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)));
    setOfflinePacks(op);
    setStorageEst(est);
  };

  useEffect(() => {
    void reloadLocal();
    contentClient.getLessonIndex().then((idx) => {
      const map: Record<string, LessonSummary> = {};
      for (const l of idx) map[l.id] = l;
      setLessonsById(map);
    });
  }, []);

  const handleCreateCollection = async () => {
    const title = newCollectionTitle.trim();
    if (title.length < 2) return;
    await kvDb.collections.put({
      id: `col-${Date.now()}`,
      title,
      isDefault: false,
      lessonIds: [],
      videoIds: [],
      questionIds: [],
      updatedAt: new Date().toISOString(),
    });
    setNewCollectionTitle('');
    await reloadLocal();
  };

  return (
    <div style={{ display: 'grid', gap: '1.25rem' }}>
      <header className="page-header" style={{ marginBottom: 0 }}>
        <h1 className="page-title">Thư viện cá nhân và dữ liệu offline</h1>
        <p className="page-subtitle">
          Lưu bài muốn đọc sau, ghi chú, bộ sưu tập theo chủ đề, lịch sử đọc và quản lý gói bài học tải về để đọc khi không có mạng.
        </p>

        <div className="chip-row" style={{ marginTop: '1rem' }}>
          <button type="button" className="chip" aria-pressed={tab === 'bookmarks'} onClick={() => setTab('bookmarks')}>Đã lưu ({bookmarks.length})</button>
          <button type="button" className="chip" aria-pressed={tab === 'collections'} onClick={() => setTab('collections')}>Bộ sưu tập ({collections.length})</button>
          <button type="button" className="chip" aria-pressed={tab === 'notes'} onClick={() => setTab('notes')}>Ghi chú ({notes.length})</button>
          <button type="button" className="chip" aria-pressed={tab === 'history'} onClick={() => setTab('history')}>Lịch sử đọc ({progress.length})</button>
          <button type="button" className="chip" aria-pressed={tab === 'offline'} onClick={() => setTab('offline')}>Quản lý Offline ({offlinePacks.length})</button>
        </div>
      </header>

      {tab === 'bookmarks' && (
        <section className="surface-panel">
          {bookmarks.length === 0 ? (
            <p style={{ margin: 0, color: 'var(--ink-secondary)' }}>Chưa có mục nào được lưu. Bạn có thể bấm "Lưu" trong bất kỳ bài học nào.</p>
          ) : (
            <div className="editorial-list">
              {bookmarks.map((bm) => (
                <div key={bm.id} className="editorial-row" style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                  <Link to={`/lesson/${bm.id}`}>{lessonsById[bm.id]?.title ?? bm.id}</Link>
                  <button
                    type="button"
                    className="btn btn-sm btn-ghost"
                    onClick={async () => {
                      await kvDb.bookmarks.delete(bm.id);
                      await reloadLocal();
                    }}
                    aria-label="Xóa khỏi danh sách lưu"
                  >
                    <Trash2 size={15} aria-hidden="true" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {tab === 'collections' && (
        <section style={{ display: 'grid', gap: '1rem' }}>
          <div className="surface-panel" style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
            <input
              type="text"
              className="input"
              value={newCollectionTitle}
              onChange={(e) => setNewCollectionTitle(e.target.value)}
              placeholder="Tên bộ sưu tập mới..."
              style={{ flex: '1 1 220px' }}
            />
            <button type="button" className="btn btn-primary" onClick={() => void handleCreateCollection()}>
              Tạo bộ sưu tập
            </button>
          </div>
          <div className="grid-2">
            {collections.map((c) => (
              <div key={c.id} className="surface-panel">
                <strong>{c.title}</strong>
                <div style={{ fontSize: '0.84rem', color: 'var(--ink-secondary)', marginTop: '4px' }}>
                  {c.lessonIds.length} bài học · {c.videoIds.length} video
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {tab === 'notes' && (
        <section className="surface-panel">
          {notes.length === 0 ? (
            <p style={{ margin: 0, color: 'var(--ink-secondary)' }}>Chưa có ghi chú nào.</p>
          ) : (
            <div className="editorial-list">
              {notes.map((n) => (
                <div key={n.id} className="editorial-row">
                  <Link to={`/lesson/${n.lessonId}`} style={{ fontWeight: 600 }}>
                    {lessonsById[n.lessonId]?.title ?? n.lessonId}
                  </Link>
                  <p style={{ margin: 0 }}>{n.noteText}</p>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {tab === 'history' && (
        <section className="surface-panel">
          {progress.length === 0 ? (
            <p style={{ margin: 0, color: 'var(--ink-secondary)' }}>Bạn chưa mở bài học nào.</p>
          ) : (
            <div className="editorial-list">
              {progress.map((p) => (
                <div key={p.lessonId} className="editorial-row">
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
                    <Link to={`/lesson/${p.lessonId}`} style={{ fontWeight: 600 }}>
                      {lessonsById[p.lessonId]?.title ?? p.lessonId}
                    </Link>
                    <span className="badge">{p.readCompleted ? 'Đã đọc xong' : `Đang đọc (${Math.round(p.scrollRatio * 100)}%)`}</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {tab === 'offline' && (
        <section className="surface-panel" style={{ display: 'grid', gap: '0.9rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.5rem' }}>
            <div>
              <strong>Dung lượng bộ nhớ thiết bị:</strong>{' '}
              {(storageEst.usageBytes / (1024 * 1024)).toFixed(2)} MB đang dùng
            </div>
            {offlinePacks.length > 0 && (
              <button
                type="button"
                className="btn btn-sm"
                onClick={async () => {
                  await clearAllOfflinePacks();
                  await reloadLocal();
                }}
              >
                Xóa tất cả gói offline
              </button>
            )}
          </div>
          <p style={{ margin: 0, fontSize: '0.86rem', color: 'var(--ink-secondary)' }}>
            Lưu ý: Video nhúng từ YouTube cần kết nối Internet để phát trực tiếp; nội dung bài đọc, công thức, sơ đồ và mô phỏng trong gói đã tải vẫn hoạt động khi ngoại tuyến.
          </p>
          {offlinePacks.length === 0 ? (
            <p style={{ margin: 0, color: 'var(--ink-muted)' }}>Chưa có gói học liệu nào được tải về thiết bị.</p>
          ) : (
            <div className="editorial-list">
              {offlinePacks.map((pack) => (
                <div key={pack.packId} className="editorial-row" style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div>
                    <strong>{pack.title}</strong>
                    <div style={{ fontSize: '0.82rem', color: 'var(--ink-secondary)' }}>
                      ~{(pack.bytesEstimate / 1024).toFixed(0)} KB · {pack.urls.length} tệp
                    </div>
                  </div>
                  <button
                    type="button"
                    className="btn btn-sm"
                    onClick={async () => {
                      await removeOfflinePack(pack.packId);
                      await reloadLocal();
                    }}
                  >
                    Xóa
                  </button>
                </div>
              ))}
            </div>
          )}
        </section>
      )}
    </div>
  );
}
