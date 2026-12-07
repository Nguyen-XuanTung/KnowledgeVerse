import { ArrowRight, BookOpen, Clock, Compass, Headphones, Shuffle } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { resolveReadingStatus } from '../../domain/reading/readingStateEngine.ts';
import { pickSurpriseStory } from '../../domain/recommendation/discoveryEngine.ts';
import type { AnthologyV2, CategoryV2, LessonProgress, StoryFormat } from '../../domain/schemas/index.ts';
import { audioEngine } from '../../infrastructure/audioEngine.ts';
import { contentClient, type StoryV2Summary } from '../../infrastructure/contentClient.ts';
import { ensureDefaultLocalState, kvDb } from '../../infrastructure/db.ts';
import { formatLabelVi } from '../components/storyLabels.ts';
import { StoryCard } from '../components/StoryCard.tsx';

function getTodaySeed(): string {
  return new Date().toISOString().slice(0, 10);
}

export function TodayPage() {
  const [categories, setCategories] = useState<CategoryV2[]>([]);
  const [stories, setStories] = useState<StoryV2Summary[]>([]);
  const [anthologies, setAnthologies] = useState<AnthologyV2[]>([]);
  const [progress, setProgress] = useState<LessonProgress[]>([]);
  const [surpriseFormat, setSurpriseFormat] = useState<'all' | StoryFormat>('all');
  const [surpriseSeedCount, setSurpriseSeedCount] = useState(0);
  const [recentSurpriseIds, setRecentSurpriseIds] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    const load = async () => {
      try {
        await ensureDefaultLocalState();
        const [v2, progRows] = await Promise.all([
          contentClient.getV2Index(),
          kvDb.progress.toArray(),
        ]);
        if (!active) return;
        setCategories(v2.categories);
        setStories(v2.stories);
        setAnthologies(v2.anthologies);
        setProgress(progRows);
      } catch (err) {
        if (active) setErrorMsg(err instanceof Error ? err.message : 'Không tải được mục Hôm nay.');
      } finally {
        if (active) setLoading(false);
      }
    };
    void load();
    return () => {
      active = false;
    };
  }, []);

  const categoryById = useMemo(() => new Map<string, CategoryV2>(categories.map((c) => [c.id, c])), [categories]);
  const progressById = useMemo(() => new Map(progress.map((p) => [p.lessonId, p])), [progress]);

  const readStoryIds = useMemo(
    () => new Set(progress.filter((p) => resolveReadingStatus(p) === 'read').map((p) => p.lessonId)),
    [progress],
  );

  const inProgressStories = useMemo(() => {
    const storyById = new Map(stories.map((s) => [s.id, s]));
    return progress
      .filter((p) => resolveReadingStatus(p) === 'in_progress')
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
      .map((p) => storyById.get(p.lessonId))
      .filter((s): s is StoryV2Summary => Boolean(s))
      .slice(0, 4);
  }, [progress, stories]);

  const heroStory = useMemo(() => {
    if (stories.length === 0) return null;
    const picked = pickSurpriseStory({
      stories: stories.filter((s) => s.format !== 'quick_read').length > 0
        ? stories.filter((s) => s.format !== 'quick_read')
        : stories,
      recentStoryIds: [],
      readStoryIds,
      seed: `hero:${getTodaySeed()}`,
    });
    return picked.story ?? stories[0] ?? null;
  }, [stories, readStoryIds]);

  const surprisePick = useMemo(() => {
    if (stories.length === 0) return null;
    const excludeHero = heroStory ? [heroStory.id, ...recentSurpriseIds] : recentSurpriseIds;
    return pickSurpriseStory({
      stories,
      recentStoryIds: excludeHero,
      readStoryIds,
      format: surpriseFormat,
      seed: `surprise:${getTodaySeed()}:${surpriseFormat}:${surpriseSeedCount}`,
    }).story;
  }, [stories, heroStory, recentSurpriseIds, readStoryIds, surpriseFormat, surpriseSeedCount]);

  const quickReads = useMemo(
    () => stories.filter((s) => s.format === 'quick_read' && s.id !== heroStory?.id).slice(0, 4),
    [stories, heroStory],
  );

  const featuredStories = useMemo(() => {
    const picked: StoryV2Summary[] = [];
    const seenCats = new Set<string>();
    for (const s of stories) {
      if (s.id === heroStory?.id || seenCats.has(s.categoryId)) continue;
      seenCats.add(s.categoryId);
      picked.push(s);
      if (picked.length >= 6) break;
    }
    return picked;
  }, [stories, heroStory]);

  const handleListenStory = async (storyId: string) => {
    const loaded = await contentClient.getV2StoryBySlugOrId(storyId);
    if (loaded) {
      await audioEngine.playStory(loaded.story);
    }
  };

  if (loading) {
    return (
      <div className="surface-panel" role="status">
        Đang bày số tạp chí hôm nay...
      </div>
    );
  }

  if (errorMsg) {
    return (
      <div className="surface-panel" role="alert">
        {errorMsg}
      </div>
    );
  }

  const heroCat = heroStory ? categoryById.get(heroStory.categoryId) : undefined;

  return (
    <div style={{ display: 'grid', gap: '2rem' }}>
      {/* Editorial Masthead */}
      <header className="page-header" style={{ marginBottom: 0 }}>
        <div className="magazine-kicker">
          <Compass size={14} aria-hidden="true" />
          <span>KnowledgeVerse 2.0</span>
        </div>
        <h1 className="page-title">Mỗi ngày, hiểu thêm một chút về thế giới.</h1>
        <p className="page-subtitle">
          Không giáo trình, không bài tập bắt buộc, không cảm giác phải đi học. Chỉ là những câu chuyện tò mò được kiểm chứng kỹ để đọc lúc rảnh hoặc nghe khi đang di chuyển.
        </p>
      </header>

      {/* Hero Lead Story */}
      {heroStory && (
        <section
          className="magazine-hero"
          aria-label="Câu chuyện mở đầu hôm nay"
          style={heroCat ? { borderTop: `4px solid ${heroCat.accentColor}` } : undefined}
        >
          <div style={{ display: 'grid', gap: '0.75rem' }}>
            <div className="story-meta-line">
              {heroCat && (
                <Link
                  to={`/category/${heroCat.slug}`}
                  className="badge"
                  style={{ color: 'var(--ink-primary)', textDecoration: 'none', gap: '6px' }}
                >
                  <span aria-hidden="true" style={{ width: '8px', height: '8px', borderRadius: '999px', background: heroCat.accentColor, flexShrink: 0 }} />
                  <span>{heroCat.title}</span>
                </Link>
              )}
              <span className="badge">{formatLabelVi(heroStory.format)}</span>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                <Clock size={14} aria-hidden="true" />
                <span>{heroStory.readingMinutes} phút đọc</span>
              </span>
            </div>

            <h2 className="magazine-hero-title">
              <Link to={`/story/${heroStory.slug}`} style={{ textDecoration: 'none', color: 'inherit' }}>
                {heroStory.title}
              </Link>
            </h2>

            <p className="magazine-hero-dek">{heroStory.dek}</p>

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.6rem', marginTop: '0.4rem' }}>
              <Link to={`/story/${heroStory.slug}`} className="btn btn-primary">
                <BookOpen size={16} aria-hidden="true" />
                <span>Đọc ngay</span>
              </Link>
              <button
                type="button"
                className="btn"
                onClick={() => void handleListenStory(heroStory.id)}
              >
                <Headphones size={16} aria-hidden="true" />
                <span>Nghe bài viết</span>
              </button>
            </div>
          </div>
        </section>
      )}

      {/* Interactive Surprise Picker */}
      <section className="surprise-bar" aria-label="Gợi ý ngẫu nhiên thú vị">
        <div style={{ display: 'grid', gap: '0.45rem', flex: '1 1 320px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
            <strong style={{ fontSize: '0.96rem' }}>Đổi món ngẫu nhiên:</strong>
            {([
              { id: 'all', label: 'Mọi độ dài' },
              { id: 'quick_read', label: 'Đọc nhanh 2 phút' },
              { id: 'story', label: 'Câu chuyện 4 phút' },
              { id: 'deep_explore', label: 'Khám phá sâu' },
            ] as const).map((opt) => (
              <button
                key={opt.id}
                type="button"
                className="chip"
                aria-pressed={surpriseFormat === opt.id}
                onClick={() => setSurpriseFormat(opt.id)}
              >
                {opt.label}
              </button>
            ))}
          </div>

          {surprisePick && (
            <div style={{ display: 'flex', alignItems: 'baseline', gap: '0.5rem', flexWrap: 'wrap' }}>
              <Link
                to={`/story/${surprisePick.slug}`}
                style={{ fontFamily: 'var(--font-serif)', fontSize: '1.12rem', fontWeight: 600, color: 'var(--ink-primary)' }}
              >
                {surprisePick.title}
              </Link>
              <span style={{ fontSize: '0.82rem', color: 'var(--ink-muted)' }}>
                ({categoryById.get(surprisePick.categoryId)?.shortLabel}, {surprisePick.readingMinutes} phút)
              </span>
            </div>
          )}
        </div>

        <button
          type="button"
          className="btn"
          onClick={() => {
            if (surprisePick) {
              setRecentSurpriseIds((prev) => [surprisePick.id, ...prev].slice(0, 12));
            }
            setSurpriseSeedCount((c) => c + 1);
          }}
        >
          <Shuffle size={16} aria-hidden="true" />
          <span>Ngẫu nhiên thú vị</span>
        </button>
      </section>

      {/* Continue Reading Strip */}
      {inProgressStories.length > 0 && (
        <section style={{ display: 'grid', gap: '0.85rem' }}>
          <div className="section-heading">
            <span>Đọc tiếp từ chỗ bạn dừng lại</span>
            <Link to="/library" style={{ fontSize: '0.88rem', color: 'var(--accent-primary)' }}>
              Mở Thư viện
            </Link>
          </div>
          <div className="grid-2">
            {inProgressStories.map((st) => (
              <StoryCard
                key={st.id}
                story={st}
                category={categoryById.get(st.categoryId)}
                progress={progressById.get(st.id)}
                onListen={(id) => void handleListenStory(id)}
              />
            ))}
          </div>
        </section>
      )}

      {/* Quick Reads 2-minute Snack */}
      {quickReads.length > 0 && (
        <section style={{ display: 'grid', gap: '0.85rem' }}>
          <div className="section-heading">
            <span>Đọc nhanh trong hai phút</span>
            <Link to="/explore?format=quick_read" style={{ fontSize: '0.88rem', color: 'var(--accent-primary)' }}>
              Xem tất cả bài ngắn
            </Link>
          </div>
          <div className="grid-2">
            {quickReads.map((st) => (
              <StoryCard
                key={st.id}
                story={st}
                category={categoryById.get(st.categoryId)}
                progress={progressById.get(st.id)}
                onListen={(id) => void handleListenStory(id)}
              />
            ))}
          </div>
        </section>
      )}

      {/* Curated Editorial Picks across Categories */}
      {featuredStories.length > 0 && (
        <section style={{ display: 'grid', gap: '0.85rem' }}>
          <div className="section-heading">
            <span>Gợi mở hôm nay từ nhiều thế giới khác nhau</span>
            <Link to="/explore" style={{ fontSize: '0.88rem', color: 'var(--accent-primary)' }}>
              Khám phá 16 chuyên mục
            </Link>
          </div>
          <div className="grid-3">
            {featuredStories.map((st) => (
              <StoryCard
                key={st.id}
                story={st}
                category={categoryById.get(st.categoryId)}
                progress={progressById.get(st.id)}
                onListen={(id) => void handleListenStory(id)}
              />
            ))}
          </div>
        </section>
      )}

      {/* Anthologies Showcase */}
      {anthologies.length > 0 && (
        <section style={{ display: 'grid', gap: '0.85rem' }}>
          <div className="section-heading">
            <span>Tuyển tập nên đọc liền mạch</span>
            <Link to="/anthologies" style={{ fontSize: '0.88rem', color: 'var(--accent-primary)' }}>
              Tất cả {anthologies.length} tuyển tập
            </Link>
          </div>
          <div className="grid-3">
            {anthologies.slice(0, 3).map((ant) => (
              <Link
                key={ant.id}
                to={`/anthology/${ant.slug}`}
                className="anthology-card"
                style={{ borderLeftColor: ant.accentTone }}
              >
                <div style={{ display: 'grid', gap: '0.4rem' }}>
                  <div className="story-meta-line">
                    <span className="badge">{ant.storyIds.length} chương</span>
                    <span>{ant.estimatedMinutes} phút trọn bộ</span>
                  </div>
                  <h3 className="story-card-title">{ant.title}</h3>
                  <p className="story-card-dek">{ant.subtitle}</p>
                </div>
                <div style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', color: 'var(--accent-primary)', fontSize: '0.88rem', fontWeight: 600 }}>
                  <span>Mở tuyển tập</span>
                  <ArrowRight size={15} aria-hidden="true" />
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* 16 Curiosity Categories Quick Directory */}
      <section style={{ display: 'grid', gap: '0.85rem' }}>
        <div className="section-heading">
          <span>Đi theo dòng tò mò riêng của bạn</span>
          <Link to="/search" style={{ fontSize: '0.88rem', color: 'var(--accent-primary)' }}>
            Tìm theo từ khóa
          </Link>
        </div>
        <div className="grid-3">
          {categories.slice(0, 6).map((cat) => (
            <Link
              key={cat.id}
              to={`/category/${cat.slug}`}
              className="category-tile"
              style={{ borderTopColor: cat.accentColor }}
            >
              <strong style={{ fontSize: '1.02rem', color: 'var(--ink-primary)' }}>{cat.title}</strong>
              <span style={{ fontSize: '0.86rem', color: 'var(--ink-secondary)', lineHeight: 1.5 }}>{cat.tagline}</span>
            </Link>
          ))}
        </div>
        <div>
          <Link to="/explore" className="btn btn-sm">
            Xem đầy đủ 16 chuyên mục khám phá
          </Link>
        </div>
      </section>
    </div>
  );
}
