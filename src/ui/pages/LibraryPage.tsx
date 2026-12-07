import { EyeOff, Settings, Trash2 } from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { computeReadingOverviewStats, resolveReadingStatus } from '../../domain/reading/readingStateEngine.ts';
import type { LessonSummary } from '../../domain/recommendation/discoveryEngine.ts';
import type { AnthologyV2, EditorialCollection, LessonProgress, UserCollection, UserNote } from '../../domain/schemas/index.ts';
import { stripVietnameseDiacritics } from '../../domain/search/searchEngine.ts';
import { contentClient, type StoryV2Summary, type WhatIfSummary } from '../../infrastructure/contentClient.ts';
import {
  clearPersonalizationHistory,
  ensureDefaultLocalState,
  getUserPreferences,
  kvDb,
  saveUserPreferences,
  type BookmarkEntry,
  type OfflinePackEntry,
} from '../../infrastructure/db.ts';
import {
  clearAllOfflinePacks,
  getStorageEstimateInfo,
  removeOfflinePack,
} from '../../infrastructure/offlineManager.ts';
import { markReadManual, markUnreadManual, toggleContentReadAgain } from '../../infrastructure/readingStateStore.ts';
import { ReadingStatusBadge } from '../components/ReadingStatusBadge.tsx';

type LibTab = 'in_progress' | 'bookmarks' | 'read' | 'read_again' | 'collections' | 'notes' | 'history' | 'offline';
type KindFilter = 'all' | 'story' | 'anthology' | 'lesson' | 'what_if' | 'video';
type SortKey = 'recent' | 'title' | 'duration';

export function LibraryPage() {
  const [tab, setTab] = useState<LibTab>('bookmarks');
  const [kindFilter, setKindFilter] = useState<KindFilter>('all');
  const [sortBy, setSortBy] = useState<SortKey>('recent');
  const [searchTerm, setSearchTerm] = useState('');
  const [confirmClearHistory, setConfirmClearHistory] = useState(false);

  const [bookmarks, setBookmarks] = useState<BookmarkEntry[]>([]);
  const [collections, setCollections] = useState<UserCollection[]>([]);
  const [editorialCollections, setEditorialCollections] = useState<EditorialCollection[]>([]);
  const [notes, setNotes] = useState<UserNote[]>([]);
  const [progress, setProgress] = useState<LessonProgress[]>([]);
  const [offlinePacks, setOfflinePacks] = useState<OfflinePackEntry[]>([]);
  const [storageEst, setStorageEst] = useState<{ usageBytes: number; quotaBytes: number }>({ usageBytes: 0, quotaBytes: 0 });
  const [lessons, setLessons] = useState<LessonSummary[]>([]);
  const [whatIfArticles, setWhatIfArticles] = useState<WhatIfSummary[]>([]);
  const [v2Stories, setV2Stories] = useState<StoryV2Summary[]>([]);
  const [v2Anthologies, setV2Anthologies] = useState<AnthologyV2[]>([]);
  const [hideStats, setHideStats] = useState(false);
  const [newCollectionTitle, setNewCollectionTitle] = useState('');

  const reloadLocal = async () => {
    await ensureDefaultLocalState();
    const [bm, col, nt, pr, op, est, prefs] = await Promise.all([
      kvDb.bookmarks.toArray(),
      kvDb.collections.toArray(),
      kvDb.notes.toArray(),
      kvDb.progress.toArray(),
      kvDb.offlinePacks.toArray(),
      getStorageEstimateInfo(),
      getUserPreferences(),
    ]);
    setBookmarks(bm.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)));
    setCollections(col);
    setNotes(nt.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)));
    setProgress(pr.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)));
    setOfflinePacks(op);
    setStorageEst(est);
    setHideStats(Boolean(prefs.hideReadingStats));
  };

  useEffect(() => {
    void reloadLocal();
    Promise.all([
      contentClient.getLessonIndex(),
      contentClient.getWhatIfIndex().catch(() => ({ groups: [], articles: [], collections: [] })),
      contentClient.getV2Index().catch(() => ({ version: '2.0.0', categories: [], stories: [], anthologies: [] })),
    ]).then(([lesIdx, wiIdx, v2Idx]) => {
      setLessons(lesIdx);
      setWhatIfArticles(wiIdx.articles);
      setEditorialCollections(wiIdx.collections);
      setV2Stories(v2Idx.stories);
      setV2Anthologies(v2Idx.anthologies);
    });
  }, []);

  const lessonsById = useMemo(() => new Map(lessons.map((l) => [l.id, l])), [lessons]);
  const whatIfById = useMemo(() => new Map(whatIfArticles.map((w) => [w.id, w])), [whatIfArticles]);
  const v2StoriesById = useMemo(() => new Map(v2Stories.map((s) => [s.id, s])), [v2Stories]);
  const v2AnthologiesById = useMemo(() => new Map(v2Anthologies.map((a) => [a.id, a])), [v2Anthologies]);
  const progressById = useMemo(() => new Map(progress.map((p) => [p.lessonId, p])), [progress]);

  const stats = useMemo(
    () => computeReadingOverviewStats({ progress, lessons, whatIfItems: whatIfArticles }),
    [progress, lessons, whatIfArticles],
  );

  const resolveItemMeta = useCallback(
    (id: string, bmKind?: string) => {
      const st = v2StoriesById.get(id);
      if (st) {
        return {
          id,
          kind: 'story' as const,
          title: st.title,
          route: `/story/${st.slug}`,
          duration: st.readingMinutes,
        };
      }
      const ant = v2AnthologiesById.get(id);
      if (ant) {
        return {
          id,
          kind: 'anthology' as const,
          title: ant.title,
          route: `/anthology/${ant.slug}`,
          duration: ant.estimatedMinutes,
        };
      }
      const wi = whatIfById.get(id);
      if (wi) {
        return {
          id,
          kind: 'what_if' as const,
          title: wi.question,
          route: `/what-if/${wi.slug}`,
          duration: wi.readingMinutesExplore,
        };
      }
      const les = lessonsById.get(id);
      if (les) {
        return {
          id,
          kind: 'lesson' as const,
          title: les.title,
          route: `/lesson/${les.id}`,
          duration: les.readingMinutesExplore,
        };
      }
      if (bmKind === 'video') {
        return { id, kind: 'video' as const, title: `Video ${id}`, route: `/videos?v=${id}`, duration: 5 };
      }
      return {
        id,
        kind: id.startsWith('st-')
          ? ('story' as const)
          : id.startsWith('ant-')
            ? ('anthology' as const)
            : id.startsWith('wi-')
              ? ('what_if' as const)
              : ('lesson' as const),
        title: id,
        route: id.startsWith('st-')
          ? `/story/${id}`
          : id.startsWith('ant-')
            ? `/anthology/${id}`
            : id.startsWith('wi-')
              ? `/what-if/${id}`
              : `/lesson/${id}`,
        duration: 5,
      };
    },
    [lessonsById, v2AnthologiesById, v2StoriesById, whatIfById],
  );

  const filterAndSort = useCallback(
    <T extends { id: string; updatedAt: string; kind?: string }>(items: T[]) => {
      const qNorm = stripVietnameseDiacritics(searchTerm).trim();
      const mapped = items
        .map((item) => ({ item, meta: resolveItemMeta(item.id, item.kind) }))
        .filter(({ meta }) => {
          if (kindFilter !== 'all' && meta.kind !== kindFilter) return false;
          if (qNorm && !stripVietnameseDiacritics(meta.title).includes(qNorm)) return false;
          return true;
        });
      if (sortBy === 'title') {
        mapped.sort((a, b) => a.meta.title.localeCompare(b.meta.title, 'vi'));
      } else if (sortBy === 'duration') {
        mapped.sort((a, b) => a.meta.duration - b.meta.duration);
      } else {
        mapped.sort((a, b) => b.item.updatedAt.localeCompare(a.item.updatedAt));
      }
      return mapped;
    },
    [kindFilter, resolveItemMeta, searchTerm, sortBy],
  );

  const inProgressRows = useMemo(
    () =>
      filterAndSort(
        progress
          .filter((p) => resolveReadingStatus(p) === 'in_progress')
          .map((p) => ({ id: p.lessonId, updatedAt: p.updatedAt, prog: p })),
      ),
    [progress, filterAndSort],
  );

  const readRows = useMemo(
    () =>
      filterAndSort(
        progress
          .filter((p) => resolveReadingStatus(p) === 'read')
          .map((p) => ({ id: p.lessonId, updatedAt: p.completedAt ?? p.updatedAt, prog: p })),
      ),
    [progress, filterAndSort],
  );

  const readAgainRows = useMemo(
    () =>
      filterAndSort(
        progress
          .filter((p) => Boolean(p.readAgain))
          .map((p) => ({ id: p.lessonId, updatedAt: p.updatedAt, prog: p })),
      ),
    [progress, filterAndSort],
  );

  const bookmarkRows = useMemo(() => filterAndSort(bookmarks), [bookmarks, filterAndSort]);

  const historyRows = useMemo(
    () => filterAndSort(progress.map((p) => ({ id: p.lessonId, updatedAt: p.lastOpenedAt ?? p.updatedAt, prog: p }))),
    [progress, filterAndSort],
  );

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
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '1rem', flexWrap: 'wrap' }}>
          <div>
            <h1 className="page-title">Thư viện cá nhân và dữ liệu offline</h1>
            <p className="page-subtitle">
              Theo dõi bài đang đọc, đã lưu, đã đọc, muốn đọc lại, ghi chú, bộ sưu tập và gói đọc ngoại tuyến trên cùng một hệ thống.
            </p>
          </div>
          <Link to="/settings" className="btn btn-sm">
            <Settings size={15} aria-hidden="true" />
            <span>Cài đặt và đồng bộ</span>
          </Link>
        </div>

        <div className="chip-row" style={{ marginTop: '1rem' }}>
          <button type="button" className="chip" aria-pressed={tab === 'bookmarks'} onClick={() => setTab('bookmarks')}>Đã lưu ({bookmarks.length})</button>
          <button type="button" className="chip" aria-pressed={tab === 'in_progress'} onClick={() => setTab('in_progress')}>Đang đọc ({stats.totalInProgress})</button>
          <button type="button" className="chip" aria-pressed={tab === 'read'} onClick={() => setTab('read')}>Đã đọc ({stats.totalRead})</button>
          <button type="button" className="chip" aria-pressed={tab === 'read_again'} onClick={() => setTab('read_again')}>Muốn đọc lại ({stats.readAgainCount})</button>
          <button type="button" className="chip" aria-pressed={tab === 'collections'} onClick={() => setTab('collections')}>Bộ sưu tập ({collections.length + editorialCollections.length})</button>
          <button type="button" className="chip" aria-pressed={tab === 'notes'} onClick={() => setTab('notes')}>Ghi chú ({notes.length})</button>
          <button type="button" className="chip" aria-pressed={tab === 'history'} onClick={() => setTab('history')}>Lịch sử ({progress.length})</button>
          <button type="button" className="chip" aria-pressed={tab === 'offline'} onClick={() => setTab('offline')}>Quản lý Offline ({offlinePacks.length})</button>
        </div>
      </header>

      {/* Calm Optional Reading Statistics */}
      {!hideStats ? (
        <section className="surface-panel" aria-label="Thống kê đọc nhẹ nhàng">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap', marginBottom: '0.5rem' }}>
            <strong style={{ fontSize: '0.95rem' }}>Nhật ký đọc thực tế của bạn</strong>
            <button
              type="button"
              className="btn btn-sm btn-ghost"
              onClick={async () => {
                setHideStats(true);
                await saveUserPreferences({ hideReadingStats: true });
              }}
            >
              <EyeOff size={14} aria-hidden="true" />
              <span>Ẩn thống kê</span>
            </button>
          </div>
          <div className="chip-row" style={{ fontSize: '0.86rem' }}>
            <span className="badge tabular-nums">Đã đọc: {stats.totalRead} / {stats.totalCatalogItems} bài</span>
            <span className="badge tabular-nums">Nếu như (What If?): {stats.whatIfRead} / {stats.whatIfTotal}</span>
            <span className="badge tabular-nums">Đang đọc: {stats.totalInProgress}</span>
            <span className="badge tabular-nums">Lĩnh vực đã chạm tới: {stats.exploredDomainCount}</span>
            <span className="badge tabular-nums">Đọc trong tuần: {stats.readLast7Days} bài</span>
            <span className="badge tabular-nums">Thời gian đọc chủ động: ~{stats.estimatedActiveMinutes} phút</span>
          </div>
        </section>
      ) : (
        <div>
          <button
            type="button"
            className="btn btn-sm btn-ghost"
            onClick={async () => {
              setHideStats(false);
              await saveUserPreferences({ hideReadingStats: false });
            }}
          >
            Hiện lại nhật ký đọc
          </button>
        </div>
      )}

      {/* Search & Filter Controls inside Library */}
      {(tab === 'bookmarks' || tab === 'in_progress' || tab === 'read' || tab === 'read_again' || tab === 'history') && (
        <div style={{ display: 'flex', gap: '0.6rem', flexWrap: 'wrap', alignItems: 'center' }}>
          <input
            type="search"
            className="input"
            aria-label="Tìm trong thư viện"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Tìm bài trong thư viện..."
            style={{ flex: '1 1 200px' }}
          />
          <select className="input" aria-label="Lọc loại nội dung" value={kindFilter} onChange={(e) => setKindFilter(e.target.value as KindFilter)} style={{ width: 'auto' }}>
            <option value="all">Tất cả nội dung</option>
            <option value="story">Câu chuyện 2.0</option>
            <option value="anthology">Tuyển tập</option>
            <option value="lesson">Lưu trữ v1: Kiến thức nền</option>
            <option value="what_if">Lưu trữ v1: Nếu như</option>
            <option value="video">Video</option>
          </select>
          <select className="input" aria-label="Sắp xếp thư viện" value={sortBy} onChange={(e) => setSortBy(e.target.value as SortKey)} style={{ width: 'auto' }}>
            <option value="recent">Gần đây nhất</option>
            <option value="title">Theo tên bài (A-Z)</option>
            <option value="duration">Theo thời lượng</option>
          </select>
        </div>
      )}

      {tab === 'bookmarks' && (
        <section className="surface-panel">
          {bookmarkRows.length === 0 ? (
            <p style={{ margin: 0, color: 'var(--ink-secondary)' }}>Chưa có mục nào được lưu phù hợp bộ lọc. Bạn có thể bấm "Lưu" trong bất kỳ bài học hoặc câu hỏi Nếu như nào.</p>
          ) : (
            <div className="editorial-list">
              {bookmarkRows.map(({ item, meta }) => (
                <div key={item.id} className="editorial-row" style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.5rem' }}>
                  <div style={{ display: 'grid', gap: '0.25rem' }}>
                    <Link to={meta.route} style={{ fontWeight: 600 }}>{meta.title}</Link>
                    <ReadingStatusBadge progress={progressById.get(item.id)} compact />
                  </div>
                  <button
                    type="button"
                    className="btn btn-sm btn-ghost"
                    onClick={async () => {
                      await kvDb.bookmarks.delete(item.id);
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

      {(tab === 'in_progress' || tab === 'read' || tab === 'read_again' || tab === 'history') && (
        <section className="surface-panel" style={{ display: 'grid', gap: '0.75rem' }}>
          {tab === 'history' && progress.length > 0 && (
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem', flexWrap: 'wrap' }}>
              {!confirmClearHistory ? (
                <button type="button" className="btn btn-sm" onClick={() => setConfirmClearHistory(true)}>
                  Xóa toàn bộ lịch sử đọc
                </button>
              ) : (
                <>
                  <button
                    type="button"
                    className="btn btn-sm btn-primary"
                    onClick={async () => {
                      await clearPersonalizationHistory();
                      setConfirmClearHistory(false);
                      await reloadLocal();
                    }}
                  >
                    Xác nhận xóa vĩnh viễn lịch sử đọc
                  </button>
                  <button type="button" className="btn btn-sm" onClick={() => setConfirmClearHistory(false)}>
                    Hủy
                  </button>
                </>
              )}
            </div>
          )}

          {(() => {
            const list = tab === 'in_progress' ? inProgressRows : tab === 'read' ? readRows : tab === 'read_again' ? readAgainRows : historyRows;
            if (list.length === 0) {
              return <p style={{ margin: 0, color: 'var(--ink-secondary)' }}>Chưa có bài viết nào trong mục này.</p>;
            }
            return (
              <div className="editorial-list">
                {list.map(({ item, meta }) => {
                  const prog = progressById.get(item.id);
                  const isRead = resolveReadingStatus(prog) === 'read';
                  return (
                    <div key={item.id} className="editorial-row">
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
                        <div style={{ display: 'grid', gap: '0.25rem' }}>
                          <Link to={meta.route} style={{ fontWeight: 600 }}>{meta.title}</Link>
                          <ReadingStatusBadge progress={prog} />
                        </div>
                        <div className="chip-row">
                          <button
                            type="button"
                            className="btn btn-sm"
                            onClick={async () => {
                              if (isRead) await markUnreadManual({ contentId: item.id });
                              else await markReadManual({ contentId: item.id });
                              await reloadLocal();
                            }}
                          >
                            {isRead ? 'Bỏ đánh dấu đã đọc' : 'Đánh dấu đã đọc'}
                          </button>
                          <button
                            type="button"
                            className="btn btn-sm btn-ghost"
                            onClick={async () => {
                              await toggleContentReadAgain(item.id);
                              await reloadLocal();
                            }}
                          >
                            {prog?.readAgain ? 'Bỏ đọc lại' : 'Đọc lại'}
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            );
          })()}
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
              placeholder="Tên bộ sưu tập cá nhân mới..."
              style={{ flex: '1 1 220px' }}
            />
            <button type="button" className="btn btn-primary" onClick={() => void handleCreateCollection()}>
              Tạo bộ sưu tập
            </button>
          </div>

          <h2 className="section-heading" style={{ margin: 0 }}>Bộ sưu tập cá nhân của bạn</h2>
          <div className="grid-2">
            {collections.map((c) => (
              <div key={c.id} className="surface-panel">
                <strong>{c.title}</strong>
                <div style={{ fontSize: '0.84rem', color: 'var(--ink-secondary)', marginTop: '4px' }}>
                  {c.lessonIds.length} bài viết | {c.videoIds.length} video
                </div>
              </div>
            ))}
          </div>

          {editorialCollections.length > 0 && (
            <>
              <h2 className="section-heading" style={{ margin: '0.5rem 0 0 0' }}>Bộ sưu tập biên tập ({editorialCollections.length})</h2>
              <div className="grid-2">
                {editorialCollections.slice(0, 24).map((ec) => (
                  <Link key={ec.id} to={`/what-if?collection=${ec.id}`} className="surface-panel" style={{ textDecoration: 'none', color: 'inherit' }}>
                    <strong>{ec.title}</strong>
                    <div style={{ fontSize: '0.84rem', color: 'var(--ink-secondary)', marginTop: '4px' }}>
                      {ec.subtitle} ({ec.itemIds.length} bài)
                    </div>
                  </Link>
                ))}
              </div>
            </>
          )}
        </section>
      )}

      {tab === 'notes' && (
        <section className="surface-panel">
          {notes.length === 0 ? (
            <p style={{ margin: 0, color: 'var(--ink-secondary)' }}>Chưa có ghi chú hoặc highlight nào.</p>
          ) : (
            <div className="editorial-list">
              {notes.map((n) => {
                const meta = resolveItemMeta(n.lessonId);
                return (
                  <div key={n.id} className="editorial-row">
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.5rem' }}>
                      <Link to={meta.route} style={{ fontWeight: 600 }}>
                        {meta.title}
                      </Link>
                      <button
                        type="button"
                        className="btn btn-sm btn-ghost"
                        aria-label="Xóa ghi chú"
                        onClick={async () => {
                          await kvDb.notes.delete(n.id);
                          await reloadLocal();
                        }}
                      >
                        <Trash2 size={14} aria-hidden="true" />
                      </button>
                    </div>
                    {n.highlightText && (
                      <blockquote style={{ margin: '0.2rem 0', fontSize: '0.88rem', color: 'var(--ink-secondary)', fontStyle: 'italic', borderLeft: '3px solid var(--highlight-border)', paddingLeft: '0.6rem' }}>
                        "{n.highlightText}"
                      </blockquote>
                    )}
                    <p style={{ margin: 0 }}>{n.noteText}</p>
                  </div>
                );
              })}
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
            Lưu ý: Video nhúng từ YouTube cần kết nối Internet để phát trực tiếp; xóa gói tải offline không làm mất tiến độ đọc, ghi chú hay dấu trang của bạn.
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
                      ~{(pack.bytesEstimate / 1024).toFixed(0)} KB | {pack.urls.length} tệp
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
