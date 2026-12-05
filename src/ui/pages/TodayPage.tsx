import { ArrowRight, Bookmark, Clock, Compass, RefreshCw, Shuffle, Sparkles, VolumeX } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { resolveReadingStatus } from '../../domain/reading/readingStateEngine.ts';
import {
  buildDailyDiscoverySession,
  pickRandomContent,
  type DiscoveryFilterMode,
  type LessonSummary,
  type UniversalDiscoveryItem,
} from '../../domain/recommendation/discoveryEngine.ts';
import { getDueSrsCards } from '../../domain/memory/memoryEngine.ts';
import type { Domain, EditorialCollection, LessonProgress, UserPreferences, VideoRecord } from '../../domain/schemas/index.ts';
import { contentClient, type WhatIfSummary } from '../../infrastructure/contentClient.ts';
import { DEFAULT_PREFERENCES, kvDb, saveUserPreferences } from '../../infrastructure/db.ts';
import { SIMULATION_CATALOG } from '../../simulations/catalog.ts';
import { PrivacyVideoPlayer } from '../components/PrivacyVideoPlayer.tsx';
import { ReadingStatusBadge } from '../components/ReadingStatusBadge.tsx';

const TIME_BUDGETS: Array<3 | 5 | 10 | 15 | 30 | 60> = [3, 5, 10, 15, 30, 60];

const RANDOM_FILTER_LABELS: Array<{ id: DiscoveryFilterMode; label: string }> = [
  { id: 'any', label: 'Bất kỳ' },
  { id: 'what_if_only', label: 'Chỉ Nếu như' },
  { id: 'unread_only', label: 'Chỉ bài chưa đọc' },
  { id: 'under_5min', label: 'Dưới 5 phút' },
  { id: 'has_video', label: 'Có video' },
  { id: 'has_simulation', label: 'Có mô phỏng' },
  { id: 'preferred_domain', label: 'Lĩnh vực yêu thích' },
  { id: 'unexplored_domain', label: 'Lĩnh vực chưa khám phá' },
];

export function TodayPage() {
  const navigate = useNavigate();
  const [domains, setDomains] = useState<Domain[]>([]);
  const [lessons, setLessons] = useState<LessonSummary[]>([]);
  const [whatIfArticles, setWhatIfArticles] = useState<WhatIfSummary[]>([]);
  const [collections, setCollections] = useState<EditorialCollection[]>([]);
  const [videos, setVideos] = useState<VideoRecord[]>([]);
  const [progress, setProgress] = useState<LessonProgress[]>([]);
  const [prefs, setPrefs] = useState<UserPreferences>(DEFAULT_PREFERENCES);
  const [dueCount, setDueCount] = useState(0);
  const [excludedIds, setExcludedIds] = useState<string[]>([]);
  const [seedOffset, setSeedOffset] = useState(0);
  const [randomMode, setRandomMode] = useState<DiscoveryFilterMode>('any');
  const [randomRecentIds, setRandomRecentIds] = useState<string[]>([]);
  const [randomNotice, setRandomNotice] = useState('');
  const [allowRevisitRead, setAllowRevisitRead] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let mounted = true;
    Promise.all([
      contentClient.getTaxonomy(),
      contentClient.getLessonIndex(),
      contentClient.getWhatIfIndex().catch(() => ({ groups: [], articles: [], collections: [] })),
      contentClient.getRegistries(),
      kvDb.progress.toArray(),
      kvDb.srsCards.toArray(),
      kvDb.preferences.get('user'),
    ])
      .then(([tax, idx, wiIdx, reg, prog, srs, savedPref]) => {
        if (!mounted) return;
        setDomains(tax.domains);
        setLessons(idx);
        setWhatIfArticles(wiIdx.articles);
        setCollections(wiIdx.collections);
        setVideos(reg.videos);
        setProgress(prog);
        setDueCount(getDueSrsCards(srs, new Date().toISOString()).length);
        if (savedPref) {
          const { key: _k, ...rest } = savedPref;
          void _k;
          const merged = { ...DEFAULT_PREFERENCES, ...rest };
          setPrefs(merged);
          if (merged.randomFilterMode && RANDOM_FILTER_LABELS.some((r) => r.id === merged.randomFilterMode)) {
            setRandomMode(merged.randomFilterMode as DiscoveryFilterMode);
          }
          if (typeof merged.allowRevisitRead === 'boolean') {
            setAllowRevisitRead(merged.allowRevisitRead);
          }
        }
        setLoading(false);
      })
      .catch(() => {
        if (mounted) setLoading(false);
      });
    return () => {
      mounted = false;
    };
  }, []);

  const progressMap = useMemo(() => new Map(progress.map((p) => [p.lessonId, p])), [progress]);
  const domainMap = useMemo(() => new Map(domains.map((d) => [d.id, d])), [domains]);

  const dateKey = `${new Date().toISOString().slice(0, 10)}:${seedOffset}`;
  const session = useMemo(
    () =>
      buildDailyDiscoverySession({
        lessons,
        domains,
        progress,
        preferences: prefs,
        dueReviewCount: dueCount,
        dateKey,
        excludeIds: excludedIds,
      }),
    [lessons, domains, progress, prefs, dueCount, dateKey, excludedIds],
  );

  // 1. Continue Reading across both What If? and Core Lessons
  const continueReading = useMemo(() => {
    const inProg = progress
      .filter((p) => resolveReadingStatus(p) === 'in_progress')
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
    for (const p of inProg) {
      const wi = whatIfArticles.find((w) => w.id === p.lessonId);
      if (wi) {
        return {
          id: wi.id,
          title: wi.question,
          summary: wi.shortAnswer,
          route: `/what-if/${wi.slug}`,
          progress: p,
          kindLabel: 'Nếu như (What If?)',
        };
      }
      const les = lessons.find((l) => l.id === p.lessonId);
      if (les) {
        return {
          id: les.id,
          title: les.title,
          summary: les.quickSummary,
          route: `/lesson/${les.id}`,
          progress: p,
          kindLabel: 'Bài học nền',
        };
      }
    }
    return null;
  }, [progress, whatIfArticles, lessons]);

  // 2. Highlighted unread What If?
  const featuredWhatIf = useMemo(() => {
    const unread = whatIfArticles.find((w) => resolveReadingStatus(progressMap.get(w.id)) === 'unread');
    return unread ?? whatIfArticles[0] ?? null;
  }, [whatIfArticles, progressMap]);

  const featuredVideo = useMemo(() => {
    if (videos.length === 0) return null;
    const dayIdx = new Date().getDate() % videos.length;
    return videos[dayIdx] ?? videos[0] ?? null;
  }, [videos]);

  const freshlyUpdatedWhatIf = useMemo(() => {
    const unread = whatIfArticles.filter((w) => resolveReadingStatus(progressMap.get(w.id)) === 'unread');
    const pool = unread.length > 0 ? unread : whatIfArticles;
    return pool.filter((w) => w.id !== featuredWhatIf?.id).slice(0, 3);
  }, [whatIfArticles, progressMap, featuredWhatIf]);

  const featuredSimulation = useMemo(() => {
    const wiSims = SIMULATION_CATALOG.filter((s) => s.originScope === 'what_if');
    if (wiSims.length === 0) return SIMULATION_CATALOG[0] ?? null;
    const idx = new Date().getDate() % wiSims.length;
    return wiSims[idx] ?? wiSims[0] ?? null;
  }, []);

  const universalPool: UniversalDiscoveryItem[] = useMemo(
    () => [
      ...whatIfArticles.map((w) => ({
        id: w.id,
        kind: 'what_if' as const,
        title: w.question,
        route: `/what-if/${w.slug}`,
        domainId: w.primaryDomainId,
        readingMinutesExplore: w.readingMinutesExplore,
        videoCount: w.videoCount,
        hasSimulation: Boolean(w.simulationId),
        summary: w.shortAnswer,
      })),
      ...lessons.map((l) => ({
        id: l.id,
        kind: 'lesson' as const,
        title: l.title,
        route: `/lesson/${l.id}`,
        domainId: l.domainId,
        readingMinutesExplore: l.readingMinutesExplore,
        videoCount: l.videoCount,
        hasSimulation: Boolean(l.simulationId),
        summary: l.quickSummary,
      })),
    ],
    [whatIfArticles, lessons],
  );

  const handleBudgetChange = async (minutes: 3 | 5 | 10 | 15 | 30 | 60) => {
    const updated = await saveUserPreferences({ dailyMinutes: minutes });
    setPrefs(updated);
  };

  const handleRandom = () => {
    const outcome = pickRandomContent({
      items: universalPool,
      progress,
      preferences: prefs,
      filter: randomMode,
      recentSessionIds: randomRecentIds,
      seed: `${Date.now()}:${seedOffset}`,
      allowRevisitRead,
    });
    if (outcome.item) {
      setRandomNotice('');
      setRandomRecentIds((prev) => [...prev.slice(-20), outcome.item!.id]);
      navigate(outcome.item.route);
    } else {
      setRandomNotice(outcome.message ?? 'Không còn bài phù hợp trong bộ lọc này.');
    }
  };

  if (loading) {
    return (
      <div style={{ display: 'grid', gap: '1.25rem' }}>
        <header className="page-header" style={{ marginBottom: 0 }}>
          <h1 className="page-title">Hôm nay khám phá gì?</h1>
          <p className="page-subtitle">Đang chuẩn bị phiên khám phá tri thức hôm nay...</p>
        </header>
      </div>
    );
  }

  return (
    <div style={{ display: 'grid', gap: '1.75rem' }}>
      <header className="page-header" style={{ marginBottom: 0 }}>
        <h1 className="page-title">Hôm nay khám phá gì?</h1>
        <p className="page-subtitle">
          Mở một câu hỏi giả định thú vị hoặc bài giải thích khoa học dễ hiểu trong một chạm.
        </p>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem', marginTop: '1rem', alignItems: 'center' }}>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', fontSize: '0.86rem', color: 'var(--ink-secondary)' }}>
            <Clock size={15} aria-hidden="true" /> Quỹ thời gian:
          </span>
          {TIME_BUDGETS.map((min) => (
            <button
              key={min}
              type="button"
              className="chip"
              aria-pressed={prefs.dailyMinutes === min}
              onClick={() => void handleBudgetChange(min)}
            >
              {min} phút
            </button>
          ))}
          <button type="button" className="btn btn-sm btn-primary" onClick={handleRandom} style={{ marginLeft: 'auto' }}>
            <Shuffle size={15} aria-hidden="true" />
            <span>Đọc một điều bất ngờ</span>
          </button>
        </div>
      </header>

      {/* 1. Continue Reading */}
      {continueReading && (
        <section aria-labelledby="continue-heading" className="surface-panel">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '1rem', flexWrap: 'wrap' }}>
            <div style={{ flex: '1 1 260px' }}>
              <div className="chip-row">
                <ReadingStatusBadge progress={continueReading.progress} />
                <span className="badge">{continueReading.kindLabel}</span>
              </div>
              <h2 id="continue-heading" style={{ margin: '0.45rem 0 0.25rem 0', fontSize: '1.15rem' }}>
                {continueReading.title}
              </h2>
              <p style={{ margin: 0, fontSize: '0.88rem', color: 'var(--ink-secondary)' }}>
                {continueReading.summary}
              </p>
            </div>
            <Link to={continueReading.route} className="btn btn-primary">
              <span>Tiếp tục đọc</span>
              <ArrowRight size={16} aria-hidden="true" />
            </Link>
          </div>
        </section>
      )}

      {/* 2. Featured Unread What If? */}
      {featuredWhatIf && (
        <section aria-labelledby="whatif-today-heading" className="surface-panel" style={{ borderLeft: '4px solid var(--accent-primary)' }}>
          <div className="chip-row" style={{ marginBottom: '0.45rem' }}>
            <span className="badge badge-info">Nếu như hôm nay</span>
            <ReadingStatusBadge progress={progressMap.get(featuredWhatIf.id)} currentRevision={featuredWhatIf.revision} compact />
            <span className="badge">{featuredWhatIf.readingMinutesExplore} phút đọc</span>
          </div>
          <h2 id="whatif-today-heading" style={{ margin: '0.15rem 0 0.35rem 0', fontFamily: 'var(--font-serif)', fontSize: '1.35rem' }}>
            <Link to={`/what-if/${featuredWhatIf.slug}`} style={{ color: 'var(--ink-primary)', textDecoration: 'none' }}>
              {featuredWhatIf.question}
            </Link>
          </h2>
          <p style={{ margin: '0 0 0.8rem 0', fontSize: '0.94rem', color: 'var(--ink-secondary)', maxWidth: '68ch' }}>
            {featuredWhatIf.hypothesisSummary}
          </p>
          <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
            <Link to={`/what-if/${featuredWhatIf.slug}`} className="btn btn-sm btn-primary">
              <span>Đọc câu hỏi này</span>
              <ArrowRight size={15} aria-hidden="true" />
            </Link>
            <Link to="/what-if" className="btn btn-sm">
              Xem chuyên mục Nếu như
            </Link>
          </div>
        </section>
      )}

      {/* Random Discovery Scope Controls */}
      <section className="surface-panel" aria-label="Khám phá ngẫu nhiên theo tiêu chí">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap', marginBottom: '0.5rem' }}>
          <strong style={{ fontSize: '0.95rem' }}>Lọc khi bấm "Đọc một điều bất ngờ"</strong>
          <label style={{ fontSize: '0.82rem', display: 'inline-flex', alignItems: 'center', gap: '0.35rem', color: 'var(--ink-secondary)' }}>
            <input
              type="checkbox"
              checked={allowRevisitRead}
              onChange={(e) => {
                setAllowRevisitRead(e.target.checked);
                void saveUserPreferences({ allowRevisitRead: e.target.checked });
              }}
            />
            <span>Cho phép lặp lại bài đã đọc khi hết kho mới</span>
          </label>
        </div>
        <div className="chip-row">
          {RANDOM_FILTER_LABELS.map((opt) => (
            <button
              key={opt.id}
              type="button"
              className="chip"
              aria-pressed={randomMode === opt.id}
              onClick={() => {
                setRandomMode(opt.id);
                setRandomNotice('');
                void saveUserPreferences({ randomFilterMode: opt.id });
              }}
            >
              {opt.label}
            </button>
          ))}
        </div>
        {randomNotice && (
          <div className="notice-box" role="status" style={{ marginTop: '0.65rem' }}>
            {randomNotice}
          </div>
        )}
      </section>

      {prefs.srsEnabled && dueCount > 0 && (
        <section className="notice-box" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '1rem', flexWrap: 'wrap' }}>
          <div>
            <strong>Ôn kiến thức:</strong> Bạn có {dueCount} câu hỏi đến hạn ôn tập theo lịch nhớ dài hạn.
          </div>
          <Link to="/review" className="btn btn-sm btn-primary">
            Ôn ngay ({dueCount})
          </Link>
        </section>
      )}

      {/* 4. Freshly Updated What If? Reads */}
      {freshlyUpdatedWhatIf.length > 0 && (
        <section aria-labelledby="fresh-whatif-heading">
          <div className="section-heading">
            <h2 id="fresh-whatif-heading" style={{ margin: 0, fontSize: '1.1rem' }}>
              Bài Nếu như mới cập nhật
            </h2>
            <Link to="/what-if" style={{ fontSize: '0.88rem' }}>
              Xem toàn bộ ({whatIfArticles.length})
            </Link>
          </div>
          <div className="grid-3">
            {freshlyUpdatedWhatIf.map((w) => (
              <Link
                key={w.id}
                to={`/what-if/${w.slug}`}
                className="surface-panel"
                style={{ textDecoration: 'none', color: 'inherit', display: 'grid', gap: '0.4rem' }}
              >
                <div className="chip-row">
                  <ReadingStatusBadge progress={progressMap.get(w.id)} currentRevision={w.revision} compact />
                  <span className="badge">{w.readingMinutesExplore}p</span>
                </div>
                <strong style={{ fontSize: '0.98rem' }}>{w.question}</strong>
                <p style={{ margin: 0, fontSize: '0.84rem', color: 'var(--ink-secondary)' }}>{w.shortAnswer.slice(0, 110)}...</p>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* 5. Time-Budgeted Discovery Recommendations & Favorite Topics */}
      <section aria-labelledby="session-heading">
        <div className="section-heading">
          <h2 id="session-heading" style={{ margin: 0, fontSize: '1.1rem' }}>
            Gợi ý cho phiên {session.budgetMinutes} phút (ước tính {session.totalEstimatedMinutes} phút)
          </h2>
          <button type="button" className="btn btn-sm btn-ghost" onClick={() => setSeedOffset((s) => s + 1)}>
            <RefreshCw size={15} aria-hidden="true" />
            <span>Đổi bộ bài</span>
          </button>
        </div>

        <div className="editorial-list">
          {session.items.map(({ lesson, estimatedMinutes, reasonText }) => {
            const dom = domainMap.get(lesson.domainId);
            const p = progressMap.get(lesson.id);
            return (
              <article key={lesson.id} className="editorial-row">
                <div className="chip-row">
                  <ReadingStatusBadge progress={p} compact />
                  <span className="badge">{dom?.title ?? 'Tri thức nền'}</span>
                  <span className="badge">{estimatedMinutes} phút đọc</span>
                  {lesson.simulationId && <span className="badge badge-success">Có mô phỏng</span>}
                </div>

                <h3 style={{ margin: '0.2rem 0', fontFamily: 'var(--font-serif)', fontSize: '1.25rem', fontWeight: 600 }}>
                  <Link to={`/lesson/${lesson.id}`} style={{ color: 'var(--ink-primary)', textDecoration: 'none' }}>
                    {lesson.title}
                  </Link>
                </h3>
                <p style={{ margin: 0, color: 'var(--ink-secondary)', fontSize: '0.94rem', maxWidth: '68ch' }}>
                  {lesson.quickSummary}
                </p>
                <div style={{ fontSize: '0.82rem', color: 'var(--ink-muted)' }}>
                  Lý do gợi ý: {reasonText}
                </div>

                <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', marginTop: '0.25rem' }}>
                  <Link to={`/lesson/${lesson.id}`} className="btn btn-sm btn-primary">
                    <span>Đọc bài</span>
                    <ArrowRight size={15} aria-hidden="true" />
                  </Link>
                  <button
                    type="button"
                    className="btn btn-sm"
                    onClick={() =>
                      void kvDb.bookmarks.put({ id: lesson.id, kind: 'lesson', updatedAt: new Date().toISOString() })
                    }
                  >
                    <Bookmark size={14} aria-hidden="true" />
                    <span>Lưu đọc sau</span>
                  </button>
                  <button
                    type="button"
                    className="btn btn-sm btn-ghost"
                    onClick={() => setExcludedIds((prev) => [...prev, lesson.id])}
                  >
                    <span>Đổi bài khác</span>
                  </button>
                  <button
                    type="button"
                    className="btn btn-sm btn-ghost"
                    onClick={async () =>
                      setPrefs(
                        await saveUserPreferences({
                          boostedTopicIds: Array.from(new Set([...prefs.boostedTopicIds, lesson.domainId])),
                        }),
                      )
                    }
                  >
                    <Sparkles size={14} aria-hidden="true" />
                    <span>Quan tâm hơn</span>
                  </button>
                  <button
                    type="button"
                    className="btn btn-sm btn-ghost"
                    onClick={async () =>
                      setPrefs(
                        await saveUserPreferences({
                          mutedTopicIds: Array.from(new Set([...prefs.mutedTopicIds, lesson.id])),
                        }),
                      )
                    }
                  >
                    <VolumeX size={14} aria-hidden="true" />
                    <span>Ẩn</span>
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      {/* 6. Curated Video & Simulation */}
      {(featuredVideo || featuredSimulation) && (
        <section aria-labelledby="video-today-heading" style={{ display: 'grid', gap: '1rem' }}>
          {featuredSimulation && (
            <div className="surface-panel" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '1rem', flexWrap: 'wrap' }}>
              <div>
                <span className="badge badge-success">Phòng thí nghiệm thú vị hôm nay</span>
                <h2 style={{ margin: '0.35rem 0 0.2rem 0', fontSize: '1.08rem' }}>{featuredSimulation.title}</h2>
                <p style={{ margin: 0, fontSize: '0.86rem', color: 'var(--ink-secondary)' }}>{featuredSimulation.explorationQuestion}</p>
              </div>
              <Link to={`/labs/${featuredSimulation.id}`} className="btn btn-sm btn-primary">
                <span>Mở mô phỏng</span>
                <ArrowRight size={15} aria-hidden="true" />
              </Link>
            </div>
          )}
          {featuredVideo && (
            <div>
              <div className="section-heading">
                <h2 id="video-today-heading" style={{ margin: 0, fontSize: '1.1rem' }}>
                  Video đáng xem hôm nay
                </h2>
                <Link to="/videos" style={{ fontSize: '0.88rem' }}>
                  Xem thư viện video
                </Link>
              </div>
              <PrivacyVideoPlayer video={featuredVideo} />
            </div>
          )}
        </section>
      )}

      {/* 5. Quick Shortcuts to Collections & Topics */}
      <section aria-label="Lối tắt khám phá">
        <div className="section-heading">
          <h2 style={{ margin: 0, fontSize: '1.08rem' }}>Lối tắt nhanh</h2>
          <Link to="/explore" style={{ fontSize: '0.88rem', display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
            <Compass size={14} aria-hidden="true" /> Mở toàn bộ bản đồ chuyên mục
          </Link>
        </div>
        <div className="chip-row">
          {collections.slice(0, 6).map((c) => (
            <Link key={c.id} to={`/what-if?collection=${c.id}`} className="chip" style={{ textDecoration: 'none' }}>
              {c.title}
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
