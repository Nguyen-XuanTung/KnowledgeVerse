import { ArrowRight, Filter, LayoutGrid, List, Shuffle, Sparkles, Zap } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { resolveReadingStatus } from '../../domain/reading/readingStateEngine.ts';
import {
  pickRandomContent,
  type LessonSummary,
  type UniversalDiscoveryItem,
} from '../../domain/recommendation/discoveryEngine.ts';
import type {
  AssetRecord,
  Domain,
  EditorialCollection,
  FeasibilityCategory,
  LessonProgress,
  UserPreferences,
  WhatIfGroup,
} from '../../domain/schemas/index.ts';
import { stripVietnameseDiacritics } from '../../domain/search/searchEngine.ts';
import { contentClient, type WhatIfSummary } from '../../infrastructure/contentClient.ts';
import { DEFAULT_PREFERENCES, kvDb } from '../../infrastructure/db.ts';
import { PageLoading } from '../components/PageState.tsx';
import { ReadingStatusBadge } from '../components/ReadingStatusBadge.tsx';
import { FEASIBILITY_LABELS_VI } from '../utils/labelsVi.ts';
import { usePageTitle } from '../utils/usePageTitle.ts';

type StatusTab = 'unread' | 'all_new' | 'in_progress' | 'read' | 'groups' | 'collections';
type ViewStyle = 'list' | 'cards' | 'quick';
type SortMode = 'recommended' | 'duration_asc' | 'duration_desc' | 'group';

const PAGE_STEP = 24;

export function WhatIfPage() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const [groups, setGroups] = useState<WhatIfGroup[]>([]);
  const [articles, setArticles] = useState<WhatIfSummary[]>([]);
  const [collections, setCollections] = useState<EditorialCollection[]>([]);
  const [domains, setDomains] = useState<Domain[]>([]);
  const [lessons, setLessons] = useState<LessonSummary[]>([]);
  const [assetsById, setAssetsById] = useState<Record<string, AssetRecord>>({});
  const [progressById, setProgressById] = useState<Record<string, LessonProgress>>({});
  const [bookmarkIds, setBookmarkIds] = useState<Set<string>>(new Set());
  const [prefs, setPrefs] = useState<UserPreferences>(DEFAULT_PREFERENCES);
  const [loading, setLoading] = useState(true);

  const [tab, setTab] = useState<StatusTab>(
    searchParams.get('collection') || searchParams.get('group') ? 'all_new' : 'unread',
  );
  const [viewStyle, setViewStyle] = useState<ViewStyle>('list');
  const [sortMode, setSortMode] = useState<SortMode>('recommended');
  const [showFilters, setShowFilters] = useState(false);

  const [query, setQuery] = useState(searchParams.get('q') ?? '');
  const [groupFilter, setGroupFilter] = useState(searchParams.get('group') ?? 'all');
  const [domainFilter, setDomainFilter] = useState(searchParams.get('domain') ?? 'all');
  const [collectionFilter, setCollectionFilter] = useState(searchParams.get('collection') ?? 'all');
  const [feasibilityFilter, setFeasibilityFilter] = useState<'all' | FeasibilityCategory>('all');
  const [difficultyFilter, setDifficultyFilter] = useState<'all' | 'discovery' | 'mechanism' | 'deep'>('all');
  const [durationFilter, setDurationFilter] = useState<'all' | 'under_5' | '5_10' | 'over_10'>('all');
  const [onlySaved, setOnlySaved] = useState(false);
  const [onlyWithVideo, setOnlyWithVideo] = useState(false);
  const [onlyWithSim, setOnlyWithSim] = useState(false);
  const [onlyWithCalc, setOnlyWithCalc] = useState(false);
  const [onlyWithImages, setOnlyWithImages] = useState(false);
  const [visibleCount, setVisibleCount] = useState(PAGE_STEP);
  const [randomMsg, setRandomMsg] = useState('');

  usePageTitle('Nếu như...');

  useEffect(() => {
    let mounted = true;
    const loadAll = async () => {
      const [wi, tax, lesIdx, reg, prog, bms, prefRow] = await Promise.all([
        contentClient.getWhatIfIndex(),
        contentClient.getTaxonomy(),
        contentClient.getLessonIndex(),
        contentClient.getRegistries(),
        kvDb.progress.toArray(),
        kvDb.bookmarks.toArray(),
        kvDb.preferences.get('user'),
      ]);
      if (!mounted) return;
      setGroups(wi.groups);
      setArticles(wi.articles);
      setCollections(wi.collections);
      setDomains(tax.domains);
      setLessons(lesIdx);
      const aMap: Record<string, AssetRecord> = {};
      for (const a of reg.assets) aMap[a.assetId] = a;
      setAssetsById(aMap);

      const pMap: Record<string, LessonProgress> = {};
      for (const p of prog) pMap[p.lessonId] = p;
      setProgressById(pMap);
      setBookmarkIds(new Set(bms.map((b) => b.id)));
      if (prefRow) {
        const { key: _k, ...rest } = prefRow;
        void _k;
        setPrefs({ ...DEFAULT_PREFERENCES, ...rest });
      }
      setLoading(false);
    };
    void loadAll().catch(() => {
      if (mounted) setLoading(false);
    });
    const onStateChanged = () => {
      void Promise.all([kvDb.progress.toArray(), kvDb.bookmarks.toArray()]).then(([prog, bms]) => {
        const pMap: Record<string, LessonProgress> = {};
        for (const p of prog) pMap[p.lessonId] = p;
        setProgressById(pMap);
        setBookmarkIds(new Set(bms.map((b) => b.id)));
      });
    };
    window.addEventListener('kv:reading-state-changed', onStateChanged);
    return () => {
      mounted = false;
      window.removeEventListener('kv:reading-state-changed', onStateChanged);
    };
  }, []);

  const groupMap = useMemo(() => new Map(groups.map((g) => [g.id, g])), [groups]);
  const domainMap = useMemo(() => new Map(domains.map((d) => [d.id, d])), [domains]);
  const activeCollection = useMemo(
    () => (collectionFilter === 'all' ? null : (collections.find((c) => c.id === collectionFilter) ?? null)),
    [collections, collectionFilter],
  );
  const collectionItemSet = useMemo(() => {
    return activeCollection ? new Set(activeCollection.itemIds) : null;
  }, [activeCollection]);
  const collectionCoreLessons = useMemo(() => {
    if (!collectionItemSet) return [];
    const qNorm = stripVietnameseDiacritics(query).trim();
    return lessons.filter((l) => {
      if (!collectionItemSet.has(l.id)) return false;
      const status = resolveReadingStatus(progressById[l.id]);
      if (tab === 'unread' && status !== 'unread') return false;
      if (tab === 'in_progress' && status !== 'in_progress') return false;
      if (tab === 'read' && status !== 'read') return false;
      if (domainFilter !== 'all' && l.domainId !== domainFilter) return false;
      if (qNorm) {
        const hay = stripVietnameseDiacritics(`${l.title} ${l.quickSummary} ${l.tags.join(' ')}`);
        if (!hay.includes(qNorm)) return false;
      }
      return true;
    });
  }, [collectionItemSet, domainFilter, lessons, progressById, query, tab]);

  const featuredArticle = useMemo(() => {
    const unread = articles.find((a) => resolveReadingStatus(progressById[a.id]) === 'unread');
    return unread ?? articles[0] ?? null;
  }, [articles, progressById]);

  const inProgressList = useMemo(() => {
    return articles
      .filter((a) => resolveReadingStatus(progressById[a.id]) === 'in_progress')
      .sort((a, b) => (progressById[b.id]?.updatedAt ?? '').localeCompare(progressById[a.id]?.updatedAt ?? ''));
  }, [articles, progressById]);

  const filtered = useMemo(() => {
    const qNorm = stripVietnameseDiacritics(query).trim();
    const res = articles.filter((a) => {
      const status = resolveReadingStatus(progressById[a.id]);
      if (tab === 'unread' && status !== 'unread') return false;
      if (tab === 'in_progress' && status !== 'in_progress') return false;
      if (tab === 'read' && status !== 'read') return false;
      if (groupFilter !== 'all' && a.groupId !== groupFilter) return false;
      if (domainFilter !== 'all' && a.primaryDomainId !== domainFilter && !a.secondaryDomainIds.includes(domainFilter)) {
        return false;
      }
      if (collectionItemSet && !collectionItemSet.has(a.id)) return false;
      if (feasibilityFilter !== 'all' && a.feasibilityCategory !== feasibilityFilter) return false;
      if (difficultyFilter !== 'all' && a.difficulty !== difficultyFilter) return false;
      if (durationFilter === 'under_5' && a.readingMinutesExplore >= 5) return false;
      if (durationFilter === '5_10' && (a.readingMinutesExplore < 5 || a.readingMinutesExplore > 10)) return false;
      if (durationFilter === 'over_10' && a.readingMinutesExplore <= 10) return false;
      if (onlySaved && !bookmarkIds.has(a.id)) return false;
      if (onlyWithVideo && a.videoCount === 0) return false;
      if (onlyWithSim && !a.simulationId) return false;
      if (onlyWithCalc && !a.hasCalculation) return false;
      if (onlyWithImages && a.visualCount === 0) return false;
      if (qNorm) {
        const hay = stripVietnameseDiacritics(
          `${a.question} ${a.hypothesisSummary} ${a.shortAnswer} ${a.tags.join(' ')} ${a.aliases.join(' ')}`,
        );
        if (!hay.includes(qNorm)) return false;
      }
      return true;
    });

    const sorted = [...res];
    if (sortMode === 'duration_asc') {
      sorted.sort((a, b) => a.readingMinutesExplore - b.readingMinutesExplore);
    } else if (sortMode === 'duration_desc') {
      sorted.sort((a, b) => b.readingMinutesExplore - a.readingMinutesExplore);
    } else if (sortMode === 'group') {
      sorted.sort((a, b) => a.groupId.localeCompare(b.groupId) || a.id.localeCompare(b.id));
    } else {
      // Prioritize flagship + unread + newer revision
      sorted.sort((a, b) => b.lastReviewedDate.localeCompare(a.lastReviewedDate) || a.id.localeCompare(b.id));
    }
    return sorted;
  }, [
    articles,
    progressById,
    tab,
    groupFilter,
    domainFilter,
    collectionItemSet,
    feasibilityFilter,
    difficultyFilter,
    durationFilter,
    onlySaved,
    onlyWithVideo,
    onlyWithSim,
    onlyWithCalc,
    onlyWithImages,
    query,
    sortMode,
    bookmarkIds,
  ]);

  const handleRandomWhatIf = () => {
    const universalPool: UniversalDiscoveryItem[] = articles.map((a) => ({
      id: a.id,
      kind: 'what_if',
      title: a.question,
      route: `/what-if/${a.slug}`,
      domainId: a.primaryDomainId,
      readingMinutesExplore: a.readingMinutesExplore,
      videoCount: a.videoCount,
      hasSimulation: Boolean(a.simulationId),
      summary: a.shortAnswer,
    }));
    const outcome = pickRandomContent({
      items: universalPool,
      progress: Object.values(progressById),
      preferences: prefs,
      filter: 'what_if_only',
      recentSessionIds: [],
      seed: String(Date.now()),
    });
    if (outcome.item) {
      setRandomMsg('');
      navigate(outcome.item.route);
    } else {
      setRandomMsg(outcome.message ?? 'Không còn bài chưa đọc.');
    }
  };

  if (loading) {
    return <PageLoading label="Đang mở chuyên mục…" />;
  }

  return (
    <div style={{ display: 'grid', gap: '1.5rem' }}>
      <header className="page-header" style={{ marginBottom: 0 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '1rem', flexWrap: 'wrap' }}>
          <div>
            <h1 className="page-title">Nếu như... (What If?)</h1>
            <p className="page-subtitle">
              Những câu hỏi giả định kỳ lạ được giải đáp bằng định luật khoa học, ước lượng Fermi, sơ đồ trực quan và mô phỏng tương tác.
            </p>
          </div>
          <button type="button" className="btn btn-primary" onClick={handleRandomWhatIf}>
            <Shuffle size={16} aria-hidden="true" />
            <span>Câu hỏi ngẫu nhiên</span>
          </button>
        </div>

        {randomMsg && (
          <div className="notice-box" role="status" style={{ marginTop: '0.75rem' }}>
            {randomMsg}
          </div>
        )}

        <div className="chip-row" style={{ marginTop: '1rem' }}>
          <button type="button" className="chip" aria-pressed={tab === 'unread'} onClick={() => { setTab('unread'); setVisibleCount(PAGE_STEP); }}>
            Chưa đọc ({articles.filter((a) => resolveReadingStatus(progressById[a.id]) === 'unread').length})
          </button>
          <button type="button" className="chip" aria-pressed={tab === 'all_new'} onClick={() => { setTab('all_new'); setVisibleCount(PAGE_STEP); }}>
            Bài mới & Tất cả ({articles.length})
          </button>
          <button type="button" className="chip" aria-pressed={tab === 'in_progress'} onClick={() => { setTab('in_progress'); setVisibleCount(PAGE_STEP); }}>
            Đang đọc ({inProgressList.length})
          </button>
          <button type="button" className="chip" aria-pressed={tab === 'read'} onClick={() => { setTab('read'); setVisibleCount(PAGE_STEP); }}>
            Đã đọc ({articles.filter((a) => resolveReadingStatus(progressById[a.id]) === 'read').length})
          </button>
          <button type="button" className="chip" aria-pressed={tab === 'groups'} onClick={() => setTab('groups')}>
            30 Chủ đề ({groups.length})
          </button>
          <button type="button" className="chip" aria-pressed={tab === 'collections'} onClick={() => setTab('collections')}>
            Bộ sưu tập ({collections.length})
          </button>
        </div>
      </header>

      {tab === 'unread' && inProgressList[0] && (
        <section className="surface-panel" aria-label="Tiếp tục bài Nếu như đang đọc">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '1rem', flexWrap: 'wrap' }}>
            <div style={{ display: 'grid', gap: '0.3rem', flex: '1 1 260px' }}>
              <ReadingStatusBadge progress={progressById[inProgressList[0].id]} currentRevision={inProgressList[0].revision} />
              <strong style={{ fontSize: '1.08rem' }}>{inProgressList[0].question}</strong>
              <p style={{ margin: 0, fontSize: '0.88rem', color: 'var(--ink-secondary)' }}>
                {inProgressList[0].shortAnswer}
              </p>
            </div>
            <Link to={`/what-if/${inProgressList[0].slug}`} className="btn btn-primary">
              <span>Đọc tiếp</span>
              <ArrowRight size={15} aria-hidden="true" />
            </Link>
          </div>
        </section>
      )}

      {tab === 'unread' && featuredArticle && !inProgressList[0] && (
        <section className="surface-panel" aria-label="Câu hỏi nổi bật">
          <div className="chip-row" style={{ marginBottom: '0.45rem' }}>
            <span className="badge badge-info" style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
              <Sparkles size={12} aria-hidden="true" /> Đề xuất đọc ngay
            </span>
            <span className="badge">{groupMap.get(featuredArticle.groupId)?.title}</span>
            <span className="badge">{featuredArticle.readingMinutesExplore} phút đọc</span>
          </div>
          <h2 style={{ margin: '0.25rem 0 0.4rem 0', fontFamily: 'var(--font-serif)', fontSize: '1.35rem' }}>
            <Link to={`/what-if/${featuredArticle.slug}`} style={{ color: 'var(--ink-primary)', textDecoration: 'none' }}>
              {featuredArticle.question}
            </Link>
          </h2>
          <p style={{ margin: '0 0 0.75rem 0', color: 'var(--ink-secondary)', fontSize: '0.94rem' }}>
            {featuredArticle.hypothesisSummary}
          </p>
          <Link to={`/what-if/${featuredArticle.slug}`} className="btn btn-sm btn-primary">
            <span>Khám phá lời giải</span>
            <ArrowRight size={15} aria-hidden="true" />
          </Link>
        </section>
      )}

      {tab === 'groups' ? (
        <section aria-label="30 nhóm chủ đề What If?">
          <div className="grid-2">
            {groups.map((g) => {
              const count = articles.filter((a) => a.groupId === g.id).length;
              return (
                <button
                  key={g.id}
                  type="button"
                  className="surface-panel"
                  style={{ textAlign: 'left', display: 'grid', gap: '0.35rem' }}
                  onClick={() => {
                    setGroupFilter(g.id);
                    setTab('all_new');
                    setVisibleCount(PAGE_STEP);
                    setSearchParams({ group: g.id });
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.5rem' }}>
                    <strong>{g.order}. {g.title}</strong>
                    <span className="badge tabular-nums">{count} bài</span>
                  </div>
                  <p style={{ margin: 0, fontSize: '0.86rem', color: 'var(--ink-secondary)' }}>{g.summary}</p>
                </button>
              );
            })}
          </div>
        </section>
      ) : tab === 'collections' ? (
        <section aria-label="Bộ sưu tập tuyển chọn">
          <div className="grid-2">
            {collections.map((c) => (
              <div key={c.id} className="surface-panel" style={{ display: 'grid', gap: '0.45rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', gap: '0.5rem', flexWrap: 'wrap' }}>
                  <strong>{c.title}</strong>
                  <span className="badge tabular-nums">{c.itemIds.length} bài, khoảng {c.estimatedMinutes} phút</span>
                </div>
                <p style={{ margin: 0, fontSize: '0.86rem', color: 'var(--ink-secondary)' }}>{c.subtitle}</p>
                <div style={{ fontSize: 'var(--text-caption)', color: 'var(--ink-muted)' }}>Tiêu chí: {c.selectionCriteria}</div>
                <div>
                  <button
                    type="button"
                    className="btn btn-sm btn-primary"
                    onClick={() => {
                      setCollectionFilter(c.id);
                      setTab('all_new');
                      setVisibleCount(PAGE_STEP);
                    }}
                  >
                    Mở bộ sưu tập
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>
      ) : (
        <section style={{ display: 'grid', gap: '1rem' }}>
          <div style={{ display: 'flex', gap: '0.6rem', flexWrap: 'wrap', alignItems: 'center' }}>
            <input
              type="search"
              className="input"
              aria-label="Tìm câu hỏi Nếu như"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setVisibleCount(PAGE_STEP);
              }}
              placeholder="Tìm câu hỏi hoặc hiện tượng (ví dụ: nhảy cùng lúc, không trọng lực, cao 10m)..."
              style={{ flex: '1 1 240px' }}
            />
            <select
              className="input"
              aria-label="Sắp xếp bài viết"
              value={sortMode}
              onChange={(e) => setSortMode(e.target.value as SortMode)}
              style={{ width: 'auto', minWidth: '170px' }}
            >
              <option value="recommended">Mới và nổi bật</option>
              <option value="duration_asc">Đọc nhanh trước</option>
              <option value="duration_desc">Đọc sâu trước</option>
              <option value="group">Theo 30 nhóm chủ đề</option>
            </select>
            <button type="button" className="btn btn-sm" onClick={() => setShowFilters((s) => !s)} aria-expanded={showFilters}>
              <Filter size={15} aria-hidden="true" />
              <span>Bộ lọc</span>
            </button>
            <div className="chip-row" role="group" aria-label="Chế độ hiển thị danh sách">
              <button type="button" className="chip" aria-pressed={viewStyle === 'list'} onClick={() => setViewStyle('list')} title="Danh sách gọn">
                <List size={14} aria-hidden="true" />
              </button>
              <button type="button" className="chip" aria-pressed={viewStyle === 'cards'} onClick={() => setViewStyle('cards')} title="Thẻ ảnh lớn">
                <LayoutGrid size={14} aria-hidden="true" />
              </button>
              <button type="button" className="chip" aria-pressed={viewStyle === 'quick'} onClick={() => setViewStyle('quick')} title="Đọc nhanh câu trả lời ngắn">
                <Zap size={14} aria-hidden="true" />
              </button>
            </div>
          </div>

          {showFilters && (
            <div className="surface-panel" style={{ display: 'grid', gap: '0.75rem' }}>
              <div className="grid-3">
                <select className="input" aria-label="Lọc theo chủ đề What If" value={groupFilter} onChange={(e) => setGroupFilter(e.target.value)}>
                  <option value="all">Tất cả 30 nhóm chủ đề</option>
                  {groups.map((g) => (
                    <option key={g.id} value={g.id}>{g.order}. {g.title}</option>
                  ))}
                </select>
                <select className="input" aria-label="Lọc theo lĩnh vực" value={domainFilter} onChange={(e) => setDomainFilter(e.target.value)}>
                  <option value="all">Tất cả 24 lĩnh vực</option>
                  {domains.map((d) => (
                    <option key={d.id} value={d.id}>{d.title}</option>
                  ))}
                </select>
                <select className="input" aria-label="Lọc theo loại giả định" value={feasibilityFilter} onChange={(e) => setFeasibilityFilter(e.target.value as 'all' | FeasibilityCategory)}>
                  <option value="all">Mọi mức độ khả thi (A-E)</option>
                  {(['A', 'B', 'C', 'D', 'E'] as const).map((cat) => (
                    <option key={cat} value={cat}>{FEASIBILITY_LABELS_VI[cat]}</option>
                  ))}
                </select>
                <select className="input" aria-label="Lọc theo thời lượng" value={durationFilter} onChange={(e) => setDurationFilter(e.target.value as 'all' | 'under_5' | '5_10' | 'over_10')}>
                  <option value="all">Mọi thời lượng đọc</option>
                  <option value="under_5">Dưới 5 phút</option>
                  <option value="5_10">5 đến 10 phút</option>
                  <option value="over_10">Trên 10 phút</option>
                </select>
                <select className="input" aria-label="Lọc theo độ khó" value={difficultyFilter} onChange={(e) => setDifficultyFilter(e.target.value as 'all' | 'discovery' | 'mechanism' | 'deep')}>
                  <option value="all">Mọi cấp độ phân tích</option>
                  <option value="discovery">Khám phá trực quan</option>
                  <option value="mechanism">Hiểu cơ chế</option>
                  <option value="deep">Chuyên sâu</option>
                </select>
                <select className="input" aria-label="Lọc theo bộ sưu tập" value={collectionFilter} onChange={(e) => setCollectionFilter(e.target.value)}>
                  <option value="all">Tất cả bộ sưu tập</option>
                  {collections.map((c) => (
                    <option key={c.id} value={c.id}>{c.title}</option>
                  ))}
                </select>
              </div>
              <div className="chip-row">
                <button type="button" className="chip" aria-pressed={onlySaved} onClick={() => setOnlySaved((v) => !v)}>Đã lưu</button>
                <button type="button" className="chip" aria-pressed={onlyWithImages} onClick={() => setOnlyWithImages((v) => !v)}>Có hình ảnh</button>
                <button type="button" className="chip" aria-pressed={onlyWithVideo} onClick={() => setOnlyWithVideo((v) => !v)}>Có video</button>
                <button type="button" className="chip" aria-pressed={onlyWithSim} onClick={() => setOnlyWithSim((v) => !v)}>Có mô phỏng</button>
                <button type="button" className="chip" aria-pressed={onlyWithCalc} onClick={() => setOnlyWithCalc((v) => !v)}>Có phép tính</button>
                <button
                  type="button"
                  className="btn btn-sm btn-ghost"
                  onClick={() => {
                    setGroupFilter('all');
                    setDomainFilter('all');
                    setCollectionFilter('all');
                    setFeasibilityFilter('all');
                    setDifficultyFilter('all');
                    setDurationFilter('all');
                    setOnlySaved(false);
                    setOnlyWithImages(false);
                    setOnlyWithVideo(false);
                    setOnlyWithSim(false);
                    setOnlyWithCalc(false);
                    setQuery('');
                  }}
                >
                  Xóa bộ lọc
                </button>
              </div>
            </div>
          )}

          {activeCollection && (
            <div className="surface-panel" aria-label="Bộ sưu tập đang chọn" style={{ display: 'grid', gap: '0.5rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '0.75rem', flexWrap: 'wrap' }}>
                <div>
                  <span className="badge badge-info">Bộ sưu tập ({activeCollection.itemIds.length} mục)</span>
                  <h2 style={{ margin: '0.35rem 0 0.25rem 0', fontSize: '1.15rem' }}>{activeCollection.title}</h2>
                  <p style={{ margin: 0, fontSize: '0.88rem', color: 'var(--ink-secondary)' }}>{activeCollection.subtitle}</p>
                </div>
                <button
                  type="button"
                  className="btn btn-sm"
                  onClick={() => {
                    setCollectionFilter('all');
                    const nextParams = new URLSearchParams(searchParams);
                    nextParams.delete('collection');
                    setSearchParams(nextParams);
                  }}
                >
                  Bỏ lọc bộ sưu tập
                </button>
              </div>
              {collectionCoreLessons.length > 0 && (
                <div style={{ display: 'grid', gap: '0.5rem', marginTop: '0.25rem' }}>
                  <strong style={{ fontSize: '0.88rem' }}>Kiến thức nền trong bộ sưu tập ({collectionCoreLessons.length} bài)</strong>
                  <div className="grid-2">
                    {collectionCoreLessons.map((les) => (
                      <div key={les.id} className="editorial-row" style={{ display: 'grid', gap: '0.35rem' }}>
                        <div className="chip-row">
                          <ReadingStatusBadge progress={progressById[les.id]} compact />
                          <span className="badge">{domainMap.get(les.domainId)?.title ?? les.domainId}</span>
                          <span className="badge">{les.readingMinutesExplore} phút</span>
                        </div>
                        <Link to={`/lesson/${les.id}`} style={{ fontWeight: 600, color: 'var(--ink-primary)', textDecoration: 'none' }}>
                          {les.title}
                        </Link>
                        <p style={{ margin: 0, fontSize: '0.84rem', color: 'var(--ink-secondary)' }}>{les.quickSummary}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {filtered.length === 0 && collectionCoreLessons.length === 0 ? (
            <div className="surface-panel">
              <p style={{ margin: '0 0 0.75rem 0' }}>Không có bài viết nào khớp với bộ lọc hiện tại.</p>
              <button type="button" className="btn btn-sm btn-primary" onClick={() => setTab('all_new')}>
                Xem tất cả bài What If?
              </button>
            </div>
          ) : (
            <>
              <div className={viewStyle === 'cards' ? 'grid-2' : 'editorial-list'}>
                {filtered.slice(0, visibleCount).map((a) => {
                  const prog = progressById[a.id];
                  const grp = groupMap.get(a.groupId);
                  const dom = domainMap.get(a.primaryDomainId);
                  const hero = assetsById[a.heroAssetId];
                  return (
                    <article
                      key={a.id}
                      className={viewStyle === 'cards' ? 'surface-panel' : 'editorial-row'}
                      style={{ display: 'grid', gap: '0.45rem' }}
                    >
                      {viewStyle === 'cards' && hero && (
                        <img
                          src={hero.localPath}
                          alt={hero.altVi}
                          loading="lazy"
                          style={{
                            width: '100%',
                            maxHeight: '190px',
                            objectFit: 'contain',
                            background: 'var(--bg-surface)',
                            borderRadius: 'var(--radius-sm)',
                            padding: '0.25rem',
                          }}
                        />
                      )}
                      <div className="chip-row">
                        <ReadingStatusBadge progress={prog} currentRevision={a.revision} compact />
                        {grp && <span className="badge">{grp.title}</span>}
                        {dom && <span className="badge">{dom.title}</span>}
                        <span className="badge">{a.readingMinutesExplore} phút</span>
                        {a.hasCalculation && <span className="badge">Phép tính</span>}
                        {a.simulationId && <span className="badge badge-success">Mô phỏng</span>}
                      </div>

                      <h3 style={{ margin: '0.1rem 0', fontFamily: 'var(--font-serif)', fontSize: '1.22rem' }}>
                        <Link to={`/what-if/${a.slug}`} style={{ color: 'var(--ink-primary)', textDecoration: 'none' }}>
                          {a.question}
                        </Link>
                      </h3>

                      {viewStyle !== 'quick' ? (
                        <p style={{ margin: 0, fontSize: '0.92rem', color: 'var(--ink-secondary)' }}>
                          {a.hypothesisSummary}
                        </p>
                      ) : (
                        <p style={{ margin: 0, fontSize: '0.92rem', color: 'var(--ink-primary)' }}>
                          <strong>Trả lời nhanh:</strong> {a.shortAnswer}
                        </p>
                      )}

                      <div>
                        <Link to={`/what-if/${a.slug}`} className="btn btn-sm">
                          <span>Mở bài</span>
                          <ArrowRight size={14} aria-hidden="true" />
                        </Link>
                      </div>
                    </article>
                  );
                })}
              </div>

              {visibleCount < filtered.length && (
                <div style={{ display: 'flex', justifyContent: 'center', marginTop: '0.5rem' }}>
                  <button
                    type="button"
                    className="btn"
                    onClick={() => setVisibleCount((c) => c + PAGE_STEP)}
                  >
                    Tải thêm ({filtered.length - visibleCount} bài còn lại)
                  </button>
                </div>
              )}
            </>
          )}
        </section>
      )}
    </div>
  );
}
