import { ArrowRight, Bookmark, Clock, RefreshCw, Shuffle, Sparkles, VolumeX } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  buildDailyDiscoverySession,
  pickRandomDiscovery,
  type LessonSummary,
} from '../../domain/recommendation/discoveryEngine.ts';
import { getDueSrsCards } from '../../domain/memory/memoryEngine.ts';
import type { Domain, LessonProgress, UserPreferences, VideoRecord } from '../../domain/schemas/index.ts';
import { contentClient } from '../../infrastructure/contentClient.ts';
import { DEFAULT_PREFERENCES, kvDb, saveUserPreferences } from '../../infrastructure/db.ts';
import { PrivacyVideoPlayer } from '../components/PrivacyVideoPlayer.tsx';

const TIME_BUDGETS: Array<3 | 5 | 10 | 15 | 30 | 60> = [3, 5, 10, 15, 30, 60];

export function TodayPage() {
  const navigate = useNavigate();
  const [domains, setDomains] = useState<Domain[]>([]);
  const [lessons, setLessons] = useState<LessonSummary[]>([]);
  const [videos, setVideos] = useState<VideoRecord[]>([]);
  const [progress, setProgress] = useState<LessonProgress[]>([]);
  const [prefs, setPrefs] = useState<UserPreferences>(DEFAULT_PREFERENCES);
  const [dueCount, setDueCount] = useState(0);
  const [excludedIds, setExcludedIds] = useState<string[]>([]);
  const [seedOffset, setSeedOffset] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let mounted = true;
    Promise.all([
      contentClient.getTaxonomy(),
      contentClient.getLessonIndex(),
      contentClient.getRegistries(),
      kvDb.progress.toArray(),
      kvDb.srsCards.toArray(),
      kvDb.preferences.get('user'),
    ])
      .then(([tax, idx, reg, prog, srs, savedPref]) => {
        if (!mounted) return;
        setDomains(tax.domains);
        setLessons(idx);
        setVideos(reg.videos);
        setProgress(prog);
        setDueCount(getDueSrsCards(srs, new Date().toISOString()).length);
        if (savedPref) {
          const { key: _k, ...rest } = savedPref;
          void _k;
          setPrefs(rest);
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

  const continueReading = useMemo(() => {
    const inProgress = progress
      .filter((p) => !p.readCompleted && p.scrollRatio > 0.05)
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))[0];
    if (!inProgress) return null;
    return lessons.find((l) => l.id === inProgress.lessonId) ?? null;
  }, [progress, lessons]);

  const featuredVideo = useMemo(() => {
    if (videos.length === 0) return null;
    const dayIdx = new Date().getDate() % videos.length;
    return videos[dayIdx] ?? videos[0] ?? null;
  }, [videos]);

  const domainMap = useMemo(() => new Map(domains.map((d) => [d.id, d])), [domains]);

  const handleBudgetChange = async (minutes: 3 | 5 | 10 | 15 | 30 | 60) => {
    const updated = await saveUserPreferences({ dailyMinutes: minutes });
    setPrefs(updated);
  };

  const handleRandom = () => {
    const recent = progress.map((p) => p.lessonId);
    const chosen = pickRandomDiscovery(
      lessons,
      recent,
      prefs.mutedTopicIds,
      `${Date.now()}:${seedOffset}`,
    );
    if (chosen) navigate(`/lesson/${chosen.id}`);
  };

  const handleSaveLater = async (lessonId: string) => {
    await kvDb.bookmarks.put({ id: lessonId, kind: 'lesson', updatedAt: new Date().toISOString() });
  };

  const handleMute = async (lessonId: string) => {
    const updated = await saveUserPreferences({
      mutedTopicIds: Array.from(new Set([...prefs.mutedTopicIds, lessonId])),
    });
    setPrefs(updated);
  };

  const handleBoost = async (domainId: string) => {
    const updated = await saveUserPreferences({
      boostedTopicIds: Array.from(new Set([...prefs.boostedTopicIds, domainId])),
    });
    setPrefs(updated);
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
          Chọn quỹ thời gian bạn đang có để đọc bài giải thích dễ hiểu, xem hình ảnh kiểm chứng và thử mô phỏng tương tác.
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
          <button type="button" className="btn btn-sm" onClick={handleRandom} style={{ marginLeft: 'auto' }}>
            <Shuffle size={15} aria-hidden="true" />
            <span>Khám phá ngẫu nhiên</span>
          </button>
        </div>
      </header>

      {continueReading && (
        <section aria-labelledby="continue-heading" className="surface-panel">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '1rem', flexWrap: 'wrap' }}>
            <div>
              <span className="badge badge-info">Đọc tiếp</span>
              <h2 id="continue-heading" style={{ margin: '0.4rem 0 0.25rem 0', fontSize: '1.1rem' }}>
                {continueReading.title}
              </h2>
              <p style={{ margin: 0, fontSize: '0.88rem', color: 'var(--ink-secondary)' }}>
                {continueReading.quickSummary}
              </p>
            </div>
            <Link to={`/lesson/${continueReading.id}`} className="btn btn-primary">
              <span>Tiếp tục đọc</span>
              <ArrowRight size={16} aria-hidden="true" />
            </Link>
          </div>
        </section>
      )}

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

      <section aria-labelledby="session-heading">
        <div className="section-heading">
          <h2 id="session-heading" style={{ margin: 0, fontSize: '1.1rem' }}>
            Gợi ý cho phiên {session.budgetMinutes} phút (ước tính {session.totalEstimatedMinutes} phút)
          </h2>
          <button
            type="button"
            className="btn btn-sm btn-ghost"
            onClick={() => setSeedOffset((s) => s + 1)}
          >
            <RefreshCw size={15} aria-hidden="true" />
            <span>Đổi bộ bài</span>
          </button>
        </div>

        <div className="editorial-list">
          {session.items.map(({ lesson, estimatedMinutes, reasonText }, idx) => {
            const dom = domainMap.get(lesson.domainId);
            return (
              <article key={lesson.id} className="editorial-row">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
                  <div className="chip-row">
                    {idx === 0 && <span className="badge badge-info">Nổi bật hôm nay</span>}
                    <span className="badge">{dom?.title ?? lesson.domainId}</span>
                    <span className="badge">{estimatedMinutes} phút đọc</span>
                    {lesson.simulationId && <span className="badge badge-success">Có mô phỏng</span>}
                  </div>
                </div>

                <h3 style={{ margin: '0.2rem 0', fontFamily: 'var(--font-serif)', fontSize: '1.3rem', fontWeight: 600 }}>
                  <Link to={`/lesson/${lesson.id}`} style={{ color: 'var(--ink-primary)', textDecoration: 'none' }}>
                    {lesson.title}
                  </Link>
                </h3>
                <p style={{ margin: 0, color: 'var(--ink-secondary)', fontSize: '0.95rem', maxWidth: '68ch' }}>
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
                  <button type="button" className="btn btn-sm" onClick={() => void handleSaveLater(lesson.id)}>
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
                    onClick={() => void handleBoost(lesson.domainId)}
                    title="Đề xuất nhiều hơn về lĩnh vực này"
                  >
                    <Sparkles size={14} aria-hidden="true" />
                    <span>Quan tâm hơn</span>
                  </button>
                  <button
                    type="button"
                    className="btn btn-sm btn-ghost"
                    onClick={() => void handleMute(lesson.id)}
                    title="Không quan tâm bài này"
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

      {featuredVideo && (
        <section aria-labelledby="video-today-heading">
          <div className="section-heading">
            <h2 id="video-today-heading" style={{ margin: 0, fontSize: '1.1rem' }}>
              Video đáng xem hôm nay
            </h2>
            <Link to="/videos" style={{ fontSize: '0.88rem' }}>
              Xem thư viện video
            </Link>
          </div>
          <PrivacyVideoPlayer video={featuredVideo} />
        </section>
      )}
    </div>
  );
}
