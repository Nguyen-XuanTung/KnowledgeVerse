import { ArrowRight, EyeOff, Settings, Trash2 } from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { computeReadingOverviewStats, resolveReadingStatus } from '../../domain/reading/readingStateEngine.ts';
import type { LessonSummary } from '../../domain/recommendation/discoveryEngine.ts';
import type { LessonProgress, UserCollection, UserNote } from '../../domain/schemas/index.ts';
import { stripVietnameseDiacritics } from '../../domain/search/searchEngine.ts';
import { contentClient, type V2IndexBundle, type WhatIfIndexBundle } from '../../infrastructure/contentClient.ts';
import {
  clearPersonalizationHistory,
  ensureDefaultLocalState,
  getUserPreferences,
  kvDb,
  saveUserPreferences,
  type BookmarkEntry,
  type OfflinePackEntry,
} from '../../infrastructure/db.ts';
import { ReadingStatusBadge } from '../components/ReadingStatusBadge.tsx';
import { usePageTitle } from '../utils/usePageTitle.ts';
import styles from './library.module.css';

type LibTab = 'in_progress' | 'bookmarks' | 'read' | 'read_again' | 'collections' | 'notes' | 'history' | 'offline';
type KindFilter = 'all' | BookmarkEntry['kind'];
type SortKey = 'recent' | 'title' | 'duration';

interface Entry {
  id: string;
  updatedAt: string;
  kind?: BookmarkEntry['kind'];
}

function inferKind(id: string): BookmarkEntry['kind'] {
  if (id.startsWith('st-')) return 'story';
  if (id.startsWith('ant-')) return 'anthology';
  if (id.startsWith('wi-')) return 'what_if';
  if (id.startsWith('bq-')) return 'big_question';
  if (id.startsWith('my-')) return 'myth';
  return 'lesson';
}

const labels: Record<BookmarkEntry['kind'], string> = {
  story: 'Bài khám phá',
  anthology: 'Tuyển tập',
  lesson: 'Kho 1.x, Kiến thức nền',
  what_if: 'Kho 1.x, Nếu như',
  video: 'Video',
  question: 'Câu hỏi',
  myth: 'Kho 1.x, Hiểu lầm',
  big_question: 'Kho 1.x, Câu hỏi lớn',
};

function resumeRoute(kind: BookmarkEntry['kind'], route: string): string {
  return kind === 'story' ? route + '?resume=1' : route;
}

function EmptyShelf({ title, children }: { title: string; children: string }) {
  return (
    <div className={styles.empty}>
      <strong>{title}</strong>
      <p>{children}</p>
      <Link className="btn" to="/explore">Khám phá bài viết <ArrowRight size={16} aria-hidden="true" /></Link>
    </div>
  );
}

export function LibraryPage() {
  usePageTitle('Thư viện');
  const [tab, setTab] = useState<LibTab>('bookmarks');
  const [kindFilter, setKindFilter] = useState<KindFilter>('all');
  const [sortBy, setSortBy] = useState<SortKey>('recent');
  const [searchTerm, setSearchTerm] = useState('');
  const [confirmClearHistory, setConfirmClearHistory] = useState(false);
  const [statsOpen, setStatsOpen] = useState(false);
  const shelf = useRef<HTMLDivElement>(null);
  const [localStatus, setLocalStatus] = useState<'loading' | 'ready' | 'unavailable'>('loading');
  const [catalogAttempt, setCatalogAttempt] = useState(0);

  const [bookmarks, setBookmarks] = useState<BookmarkEntry[]>([]);
  const [collections, setCollections] = useState<UserCollection[]>([]);
  const [notes, setNotes] = useState<UserNote[]>([]);
  const [progress, setProgress] = useState<LessonProgress[]>([]);
  const [offlinePacks, setOfflinePacks] = useState<OfflinePackEntry[]>([]);
  const [storageUsage, setStorageUsage] = useState<number>();
  const [packAvailability, setPackAvailability] = useState(new Map<string, boolean>());
  const [lessons, setLessons] = useState<LessonSummary[] | null>();
  const [whatIf, setWhatIf] = useState<WhatIfIndexBundle | null>();
  const [currentIndex, setCurrentIndex] = useState<V2IndexBundle | null>();
  const [hideStats, setHideStats] = useState(false);
  const [newCollectionTitle, setNewCollectionTitle] = useState('');
  const [actionFailed, setActionFailed] = useState(false);

  const reloadLocal = useCallback(async () => {
    try {
      await ensureDefaultLocalState();
      const [bm, col, nt, pr, op, prefs] = await Promise.all([
        kvDb.bookmarks.toArray(), kvDb.collections.toArray(), kvDb.notes.toArray(),
        kvDb.progress.toArray(), kvDb.offlinePacks.toArray(), getUserPreferences(),
      ]);
      setBookmarks(bm.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)));
      setCollections(col);
      setNotes(nt.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)));
      setProgress(pr.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)));
      setOfflinePacks(op);
      setHideStats(Boolean(prefs.hideReadingStats));
      setLocalStatus('ready');
    } catch {
      setLocalStatus('unavailable');
    }
  }, []);

  useEffect(() => { void reloadLocal(); }, [reloadLocal]);

  const inProgress = useMemo(() => progress.filter((row) => resolveReadingStatus(row) === 'in_progress'), [progress]);
  const read = useMemo(() => progress.filter((row) => resolveReadingStatus(row) === 'read'), [progress]);
  const readAgain = useMemo(() => progress.filter((row) => row.readAgain), [progress]);
  const activeProgress = tab === 'in_progress' ? inProgress
    : tab === 'read' ? read
      : tab === 'read_again' ? readAgain
        : tab === 'history' ? progress : undefined;
  const resume = inProgress[0];
  const relevantKinds = new Set<BookmarkEntry['kind']>();
  if (resume) relevantKinds.add(inferKind(resume.lessonId));
  if (tab === 'bookmarks') bookmarks.forEach((bookmark) => relevantKinds.add(bookmark.kind));
  if (tab === 'notes') notes.forEach((note) => relevantKinds.add(inferKind(note.lessonId)));
  activeProgress?.forEach((row) => relevantKinds.add(inferKind(row.lessonId)));
  const showStats = statsOpen && !hideStats;
  const needsCurrent = showStats || relevantKinds.has('story') || relevantKinds.has('anthology');
  const needsLessons = showStats || relevantKinds.has('lesson');
  const needsWhatIf = showStats || tab === 'collections' || relevantKinds.has('what_if');

  useEffect(() => {
    if (!needsCurrent) return;
    let active = true;
    void contentClient.getV2Index().then(
      (index) => { if (active) setCurrentIndex(index); },
      () => { if (active) setCurrentIndex(null); },
    );
    return () => { active = false; };
  }, [needsCurrent, catalogAttempt]);

  useEffect(() => {
    if (!needsLessons) return;
    let active = true;
    void contentClient.getLessonIndex().then(
      (items) => { if (active) setLessons(items); },
      () => { if (active) setLessons(null); },
    );
    return () => { active = false; };
  }, [needsLessons, catalogAttempt]);

  useEffect(() => {
    if (!needsWhatIf) return;
    let active = true;
    void contentClient.getWhatIfIndex().then(
      (index) => { if (active) setWhatIf(index); },
      () => { if (active) setWhatIf(null); },
    );
    return () => { active = false; };
  }, [needsWhatIf, catalogAttempt]);

  useEffect(() => {
    if (tab !== 'offline') return;
    let active = true;
    void import('../../infrastructure/offlineManager.ts').then(async ({ getStorageEstimateInfo, isOfflinePackAvailable }) => {
      const [estimate, checks] = await Promise.all([
        getStorageEstimateInfo().catch(() => null),
        Promise.all(offlinePacks.map(async (pack) => [pack.packId, await isOfflinePackAvailable(pack)] as const)),
      ]);
      if (!active) return;
      setStorageUsage(estimate?.usageBytes);
      setPackAvailability(new Map(checks));
    }).catch(() => { if (active) setStorageUsage(undefined); });
    return () => { active = false; };
  }, [tab, offlinePacks]);

  const lessonsById = useMemo(() => new Map(lessons?.map((item) => [item.id, item])), [lessons]);
  const whatIfById = useMemo(() => new Map(whatIf?.articles.map((item) => [item.id, item])), [whatIf]);
  const storiesById = useMemo(() => new Map(currentIndex?.stories.map((item) => [item.id, item])), [currentIndex]);
  const anthologiesById = useMemo(() => new Map(currentIndex?.anthologies.map((item) => [item.id, item])), [currentIndex]);
  const progressById = useMemo(() => new Map(progress.map((row) => [row.lessonId, row])), [progress]);

  const resolveItemMeta = (id: string, kind = inferKind(id)) => {
    const story = storiesById.get(id);
    const anthology = anthologiesById.get(id);
    const question = whatIfById.get(id);
    const lesson = lessonsById.get(id);
    const key = encodeURIComponent(id);
    switch (kind) {
      case 'story': return { kind, title: story?.title ?? id, route: `/story/${story?.slug ?? key}`, duration: story?.readingMinutes };
      case 'anthology': return { kind, title: anthology?.title ?? id, route: `/anthology/${anthology?.slug ?? key}`, duration: anthology?.estimatedMinutes };
      case 'what_if': return { kind, title: question?.question ?? id, route: `/what-if/${question?.slug ?? key}`, duration: question?.readingMinutesExplore };
      case 'video': return { kind, title: `Video ${id}`, route: `/videos?v=${key}`, duration: undefined };
      case 'myth': return { kind, title: id, route: '/myths', duration: undefined };
      case 'big_question': return { kind, title: id, route: '/questions', duration: undefined };
      default: return { kind, title: lesson?.title ?? id, route: `/lesson/${key}`, duration: lesson?.readingMinutesExplore };
    }
  };

  const activeEntries: Entry[] = tab === 'bookmarks' ? bookmarks : activeProgress?.map((row) => ({
    id: row.lessonId,
    updatedAt: tab === 'read' ? row.completedAt ?? row.updatedAt
      : tab === 'history' ? row.lastOpenedAt ?? row.updatedAt : row.updatedAt,
  })) ?? [];
  const search = stripVietnameseDiacritics(searchTerm.trim());
  const entries = activeEntries
    .map((row) => ({ row, meta: resolveItemMeta(row.id, row.kind) }))
    .filter(({ meta }) => (kindFilter === 'all' || kindFilter === meta.kind)
      && (!search || stripVietnameseDiacritics(meta.title).includes(search)))
    .sort((a, b) => {
      if (sortBy === 'title') return a.meta.title.localeCompare(b.meta.title, 'vi');
      if (sortBy === 'duration') return (a.meta.duration ?? Number.MAX_SAFE_INTEGER) - (b.meta.duration ?? Number.MAX_SAFE_INTEGER);
      return b.row.updatedAt.localeCompare(a.row.updatedAt);
    });

  const stats = showStats ? computeReadingOverviewStats({
    progress, lessons: lessons ?? [], whatIfItems: whatIf?.articles ?? [], stories: currentIndex?.stories ?? [],
  }) : undefined;
  const readCount = (items: Array<{ id: string }> | undefined | null) =>
    items ? `${items.filter(({ id }) => resolveReadingStatus(progressById.get(id)) === 'read').length} / ${items.length}` : 'Chưa có mục lục';
  const hasCatalogError = (needsCurrent && currentIndex === null) || (needsLessons && lessons === null) || (needsWhatIf && whatIf === null);
  const resumeMeta = resume ? resolveItemMeta(resume.lessonId) : undefined;

  const runAction = async (action: () => Promise<unknown>) => {
    setActionFailed(false);
    try {
      await action();
      await reloadLocal();
    } catch {
      setActionFailed(true);
    }
  };

  const selectTab = (next: LibTab) => {
    setTab(next);
    setConfirmClearHistory(false);
    setActionFailed(false);
    if (next !== 'bookmarks' && next !== 'in_progress' && next !== 'notes') shelf.current?.focus();
  };

  const tabButton = (key: LibTab, label: string, count?: number) => (
    <button key={key} type="button" className={styles.tab} aria-pressed={tab === key} onClick={() => selectTab(key)}>
      {label}{count === undefined ? '' : ` (${count})`}
    </button>
  );

  const handleCreateCollection = () => {
    const title = newCollectionTitle.trim();
    if (title.length < 2) return;
    void runAction(async () => {
      await kvDb.collections.put({
        id: `col-${crypto.randomUUID()}`,
        title, isDefault: false, lessonIds: [], videoIds: [], questionIds: [],
        updatedAt: new Date().toISOString(),
      });
      setNewCollectionTitle('');
    });
  };

  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <h1 className="page-title">Thư viện</h1>
        <Link to="/settings" className="btn">
          <Settings size={16} aria-hidden="true" /> Cài đặt
        </Link>
      </header>

      {localStatus === 'loading' && <p role="status">Đang mở thư viện...</p>}
      {localStatus === 'unavailable' && (
        <div className="surface-panel">
          <p role="alert">Trình duyệt chưa cho phép mở dữ liệu đã lưu trên thiết bị này.</p>
          <button type="button" className="btn" onClick={() => void reloadLocal()}>Thử lại</button>
        </div>
      )}

      {localStatus === 'ready' && (
        <>
          {resume && resumeMeta && (
            <section className={`cloth ${styles.resume}`} data-cloth data-tone={storiesById.get(resume.lessonId)?.categoryId} aria-labelledby="library-resume">
              <h2 className="cloth-soft" id="library-resume">Đọc tiếp</h2>
              <Link to={resumeRoute(resumeMeta.kind, resumeMeta.route)} className={styles.resumeTitle}>{resumeMeta.title}</Link>
              <ReadingStatusBadge progress={resume} compact />
            </section>
          )}

          <div className={styles.grid}>
            <div className={styles.primary} tabIndex={-1} ref={shelf}>
              <div className={styles.tabs} role="group" aria-label="Mục thường dùng">
                {tabButton('bookmarks', 'Đã lưu', bookmarks.length)}
                {tabButton('in_progress', 'Đang đọc', inProgress.length)}
                {tabButton('notes', 'Ghi chú', notes.length)}
              </div>

              {actionFailed && <p role="alert">Chưa lưu được thay đổi. Hãy thử lại.</p>}
              {hasCatalogError && (
                <p className={styles.meta} role="status">
                  Chưa tải đủ mục lục. Mục đã lưu vẫn còn trên thiết bị.{' '}
                  <button type="button" className="btn btn-sm" onClick={() => setCatalogAttempt((n) => n + 1)}>Tải lại mục lục</button>
                </p>
              )}

              {activeEntries.length > 0 && (
                <details className={styles.filter}>
                  <summary>Lọc và sắp xếp</summary>
                  <div className={styles.filterFields}>
                    <input type="search" className="input" aria-label="Tìm trong thư viện" value={searchTerm}
                      onChange={(event) => setSearchTerm(event.target.value)} placeholder="Tìm tên bài..." />
                    <select className="input" aria-label="Lọc loại nội dung" value={kindFilter}
                      onChange={(event) => setKindFilter(event.target.value as KindFilter)}>
                      <option value="all">Tất cả nội dung</option>
                      <optgroup label="Kho hiện hành">
                        <option value="story">Bài khám phá</option>
                        <option value="anthology">Tuyển tập</option>
                      </optgroup>
                      <optgroup label="Kho lưu trữ 1.x">
                        <option value="lesson">Kiến thức nền</option>
                        <option value="what_if">Nếu như</option>
                      </optgroup>
                      <option value="video">Video</option>
                    </select>
                    <select className="input" aria-label="Sắp xếp thư viện" value={sortBy}
                      onChange={(event) => setSortBy(event.target.value as SortKey)}>
                      <option value="recent">Gần đây nhất</option>
                      <option value="title">Theo tên bài</option>
                      <option value="duration">Theo thời lượng</option>
                    </select>
                  </div>
                </details>
              )}

              {tab === 'history' && progress.length > 0 && (
                <div className={styles.actions}>
                  {!confirmClearHistory ? (
                    <button type="button" className="btn btn-sm" onClick={() => setConfirmClearHistory(true)}>Xóa toàn bộ lịch sử đọc</button>
                  ) : (
                    <>
                      <button type="button" className="btn btn-sm btn-primary" onClick={() => void runAction(async () => {
                        await clearPersonalizationHistory();
                        setConfirmClearHistory(false);
                      })}>Xác nhận xóa vĩnh viễn lịch sử đọc</button>
                      <button type="button" className="btn btn-sm" onClick={() => setConfirmClearHistory(false)}>Hủy</button>
                    </>
                  )}
                </div>
              )}

              {(tab === 'bookmarks' || activeProgress) && (
                <section aria-label={tab === 'bookmarks' ? 'Bài đã lưu' : 'Danh sách đọc'}>
                  {entries.length > 0 ? (
                    <ul className={styles.items}>
                      {entries.map(({ row, meta }) => {
                        const record = progressById.get(row.id);
                        const isRead = resolveReadingStatus(record) === 'read';
                        return (
                          <li key={row.id} className={styles.row} data-tone={storiesById.get(row.id)?.categoryId}>
                            <div>
                              <p className={styles.meta}>{labels[meta.kind]}</p>
                              <Link className={styles.itemTitle} to={tab === 'in_progress' ? resumeRoute(meta.kind, meta.route) : meta.route}>{meta.title}</Link>
                              {record && <div><ReadingStatusBadge progress={record} compact /></div>}
                            </div>
                            {tab === 'bookmarks' ? (
                              <button type="button" className="btn btn-ghost" aria-label="Xóa khỏi danh sách lưu"
                                onClick={() => void runAction(() => kvDb.bookmarks.delete(row.id))}>
                                <Trash2 size={16} aria-hidden="true" />
                              </button>
                            ) : (
                              <div className={styles.actions}>
                                <button type="button" className="btn btn-sm" onClick={() => void runAction(async () => {
                                  const { markReadManual, markUnreadManual } = await import('../../infrastructure/readingStateStore.ts');
                                  await (isRead ? markUnreadManual : markReadManual)({ contentId: row.id });
                                })}>
                                  {isRead ? 'Bỏ đánh dấu đã đọc' : 'Đánh dấu đã đọc'}
                                </button>
                                <button type="button" className="btn btn-sm btn-ghost" onClick={() => void runAction(async () => {
                                  const { toggleContentReadAgain } = await import('../../infrastructure/readingStateStore.ts');
                                  await toggleContentReadAgain(row.id);
                                })}>
                                  {record?.readAgain ? 'Bỏ đọc lại' : 'Đọc lại'}
                                </button>
                              </div>
                            )}
                          </li>
                        );
                      })}
                    </ul>
                  ) : activeEntries.length ? (
                    <p className={styles.meta}>Không tìm thấy mục phù hợp. Thử đổi từ khóa hoặc bỏ bớt bộ lọc.</p>
                  ) : tab === 'bookmarks' ? (
                    <EmptyShelf title="Chưa có bài nào được lưu">Bấm Lưu khi gặp một bài muốn giữ lại. Bài đó sẽ có mặt ở đây.</EmptyShelf>
                  ) : (
                    <EmptyShelf title="Mục này chưa có bài viết">Chọn một bài để đọc. Tiến độ trên thiết bị sẽ tự lưu khi bạn đọc dở.</EmptyShelf>
                  )}
                </section>
              )}

              {tab === 'notes' && (
                <section aria-label="Ghi chú đã lưu">
                  {notes.length === 0 ? (
                    <EmptyShelf title="Chưa có ghi chú">Bôi đen một đoạn hoặc ghi lại điều bạn muốn nhớ trong khi đọc bài.</EmptyShelf>
                  ) : (
                    <ul className={styles.items}>
                      {notes.map((note) => {
                        const meta = resolveItemMeta(note.lessonId);
                        return (
                          <li key={note.id} className={styles.row} data-tone={storiesById.get(note.lessonId)?.categoryId}>
                            <div>
                              <p className={styles.meta}>{labels[meta.kind]}</p>
                              <Link className={styles.itemTitle} to={meta.route}>{meta.title}</Link>
                              {note.highlightText && <blockquote className={styles.quote}>{note.highlightText}</blockquote>}
                              {note.noteText && <p className={styles.note}>{note.noteText}</p>}
                            </div>
                            <button type="button" className="btn btn-ghost" aria-label="Xóa ghi chú"
                              onClick={() => void runAction(() => kvDb.notes.delete(note.id))}>
                              <Trash2 size={16} aria-hidden="true" />
                            </button>
                          </li>
                        );
                      })}
                    </ul>
                  )}
                </section>
              )}

              {tab === 'collections' && (
                <section aria-label="Bộ sưu tập" className={styles.primary}>
                  <div className={styles.actions}>
                    <input type="text" className="input" value={newCollectionTitle} aria-label="Tên bộ sưu tập"
                      onChange={(event) => setNewCollectionTitle(event.target.value)} placeholder="Tên bộ sưu tập mới" />
                    <button type="button" className="btn btn-primary" onClick={handleCreateCollection}>Tạo bộ sưu tập</button>
                  </div>
                  <h2 className={styles.subhead}>Bộ sưu tập của bạn</h2>
                  <ul className={styles.items}>
                    {collections.map((collection) => (
                      <li key={collection.id} className={styles.row}>
                        <div><strong>{collection.title}</strong>
                          <p className={styles.meta}>{collection.lessonIds.length} bài, {collection.videoIds.length} video</p>
                        </div>
                      </li>
                    ))}
                  </ul>
                  {whatIf?.collections.length ? (
                    <>
                      <h2 className={styles.subhead}>Bộ sưu tập Nếu như, kho 1.x</h2>
                      <ul className={styles.items}>
                        {whatIf.collections.slice(0, 24).map((collection) => (
                          <li key={collection.id} className={styles.row}>
                            <div>
                              <Link className={styles.itemTitle} to={`/what-if?collection=${collection.id}`}>{collection.title}</Link>
                              <p className={styles.meta}>{collection.subtitle} ({collection.itemIds.length} bài)</p>
                            </div>
                          </li>
                        ))}
                      </ul>
                    </>
                  ) : null}
                </section>
              )}

              {tab === 'offline' && (
                <section aria-labelledby="library-offline" className={styles.primary}>
                  <h2 className={styles.subhead} id="library-offline">Đọc ngoại tuyến</h2>
                  <p className={styles.meta}>Video YouTube vẫn cần mạng. Bỏ gói khỏi danh sách không làm mất tiến độ hay ghi chú. Tệp dùng chung có thể còn trong bộ nhớ trình duyệt.</p>
                  {storageUsage !== undefined && <p className={styles.meta}>Dung lượng đang dùng: {(storageUsage / 1048576).toLocaleString('vi-VN', { maximumFractionDigits: 2 })} MB</p>}
                  {offlinePacks.length ? (
                    <>
                      <div><button type="button" className="btn btn-sm" onClick={() => void runAction(async () => {
                        const { clearAllOfflinePacks } = await import('../../infrastructure/offlineManager.ts');
                        await clearAllOfflinePacks();
                      })}>Bỏ tất cả gói khỏi danh sách</button></div>
                      <ul className={styles.items}>
                        {offlinePacks.map((pack) => (
                          <li key={pack.packId} className={styles.row}>
                            <div><strong>{pack.title}</strong>
                              <p className={styles.meta}>{Math.round(pack.bytesEstimate / 1024)} KB, {pack.urls.length} tệp</p>
                              {packAvailability.get(pack.packId) === false && <p className={styles.meta}>Cần tải lại. Hãy mở nội dung khi có mạng để lưu lại.</p>}
                            </div>
                            <button type="button" className="btn btn-sm" onClick={() => void runAction(async () => {
                              const { removeOfflinePack } = await import('../../infrastructure/offlineManager.ts');
                              await removeOfflinePack(pack.packId);
                            })}>Bỏ khỏi danh sách</button>
                          </li>
                        ))}
                      </ul>
                    </>
                  ) : <p className={styles.meta}>Chưa có gói đọc ngoại tuyến. Mở một bài rồi chọn lưu để đọc khi mất mạng.</p>}
                </section>
              )}
            </div>

            <aside className={styles.secondary} aria-label="Sắp xếp thư viện">
              <div className={styles.tools} role="group" aria-label="Các mục khác">
                {tabButton('read', 'Đã đọc', read.length)}
                {tabButton('read_again', 'Muốn đọc lại', readAgain.length)}
                {tabButton('collections', 'Bộ sưu tập', collections.length)}
                {tabButton('history', 'Lịch sử', progress.length)}
                {tabButton('offline', 'Quản lý ngoại tuyến', offlinePacks.length)}
              </div>
              {hideStats ? (
                <button type="button" className="btn btn-sm btn-ghost"
                  onClick={() => void runAction(() => saveUserPreferences({ hideReadingStats: false }))}>Hiện lại nhật ký đọc</button>
              ) : (
                <details className={styles.stats} onToggle={(event) => setStatsOpen(event.currentTarget.open)}>
                  <summary>Thống kê đọc</summary>
                  <dl>
                    <dt>Bài khám phá đã đọc</dt><dd>{readCount(currentIndex?.stories)}</dd>
                    <dt>Kho 1.x, Kiến thức nền</dt><dd>{readCount(lessons)}</dd>
                    <dt>Kho 1.x, Nếu như</dt><dd>{readCount(whatIf?.articles)}</dd>
                    <dt>Lĩnh vực đã khám phá trong kho 1.x</dt><dd>{stats?.exploredDomainCount ?? 0}</dd>
                    <dt>Đã đọc trong tuần</dt><dd>{stats?.readLast7Days ?? 0} bài</dd>
                    <dt>Thời gian đọc chủ động</dt>
                    <dd>{stats && stats.estimatedActiveMinutes > 0 ? `Khoảng ${stats.estimatedActiveMinutes} phút`
                      : progress.some((row) => (row.activeSeconds ?? 0) > 0) ? 'Chưa tới một phút' : 'Chưa ghi nhận'}</dd>
                  </dl>
                  <p className={styles.meta}>Mỗi hàng là số bài đã đọc trên tổng số bài trong riêng kho đó.</p>
                  <button type="button" className="btn btn-sm btn-ghost"
                    onClick={() => void runAction(() => saveUserPreferences({ hideReadingStats: true }))}>
                    <EyeOff size={15} aria-hidden="true" /> Ẩn thống kê
                  </button>
                </details>
              )}
            </aside>
          </div>
        </>
      )}
    </div>
  );
}
