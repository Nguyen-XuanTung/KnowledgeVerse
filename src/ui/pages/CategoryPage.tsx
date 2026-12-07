import { ArrowLeft } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import type { AnthologyV2, CategoryV2, LessonProgress, StoryFormat } from '../../domain/schemas/index.ts';
import { audioEngine } from '../../infrastructure/audioEngine.ts';
import { contentClient, type StoryV2Summary } from '../../infrastructure/contentClient.ts';
import { ensureDefaultLocalState, kvDb } from '../../infrastructure/db.ts';
import { StoryCard } from '../components/StoryCard.tsx';

export function CategoryPage() {
  const { slug } = useParams<{ slug: string }>();
  const [category, setCategory] = useState<CategoryV2 | null>(null);
  const [stories, setStories] = useState<StoryV2Summary[]>([]);
  const [anthologies, setAnthologies] = useState<AnthologyV2[]>([]);
  const [progress, setProgress] = useState<LessonProgress[]>([]);
  const [formatFilter, setFormatFilter] = useState<'all' | StoryFormat>('all');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    void ensureDefaultLocalState()
      .then(() => Promise.all([contentClient.getV2Index(), kvDb.progress.toArray()]))
      .then(([v2, prog]) => {
        if (!active) return;
        const matchedCat = v2.categories.find((c) => c.slug === slug || c.id === slug) ?? null;
        setCategory(matchedCat);
        const catStories = matchedCat ? v2.stories.filter((s) => s.categoryId === matchedCat.id) : [];
        setStories(catStories);
        const catAntIds = new Set(catStories.flatMap((s) => s.anthologyIds));
        setAnthologies(v2.anthologies.filter((a) => catAntIds.has(a.id)));
        setProgress(prog);
        setLoading(false);
      })
      .catch(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [slug]);

  const progressById = useMemo(() => new Map(progress.map((p) => [p.lessonId, p])), [progress]);

  const visibleStories = useMemo(
    () => (formatFilter === 'all' ? stories : stories.filter((s) => s.format === formatFilter)),
    [stories, formatFilter],
  );

  const handleListenStory = async (storyId: string) => {
    const loaded = await contentClient.getV2StoryBySlugOrId(storyId);
    if (loaded) await audioEngine.playStory(loaded.story);
  };

  if (loading) {
    return <div className="surface-panel" role="status">Đang tải chuyên mục...</div>;
  }

  if (!category) {
    return (
      <div className="surface-panel" style={{ display: 'grid', gap: '0.75rem' }}>
        <h1 className="page-title">Không tìm thấy chuyên mục</h1>
        <Link to="/explore" className="btn btn-sm" style={{ width: 'fit-content' }}>
          Quay lại 16 chuyên mục
        </Link>
      </div>
    );
  }

  return (
    <div style={{ display: 'grid', gap: '1.5rem' }}>
      <header className="page-header" style={{ marginBottom: 0, borderBottomColor: category.accentColor }}>
        <Link to="/explore" className="btn btn-sm btn-ghost" style={{ marginBottom: '0.6rem', paddingLeft: 0 }}>
          <ArrowLeft size={15} aria-hidden="true" />
          <span>16 chuyên mục khám phá</span>
        </Link>
        <div className="magazine-kicker" style={{ color: 'var(--accent-primary)' }}>
          Chuyên mục {category.order}
        </div>
        <h1 className="page-title">{category.title}</h1>
        <p className="page-subtitle">{category.description}</p>

        <div className="chip-row" style={{ marginTop: '1rem' }}>
          {([
            { id: 'all', label: `Tất cả (${stories.length})` },
            { id: 'quick_read', label: 'Đọc nhanh' },
            { id: 'story', label: 'Câu chuyện' },
            { id: 'deep_explore', label: 'Khám phá sâu' },
          ] as const).map((opt) => (
            <button
              key={opt.id}
              type="button"
              className="chip"
              aria-pressed={formatFilter === opt.id}
              onClick={() => setFormatFilter(opt.id)}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </header>

      <div className="grid-2">
        {visibleStories.map((st) => (
          <StoryCard
            key={st.id}
            story={st}
            category={category}
            progress={progressById.get(st.id)}
            showCategoryBadge={false}
            onListen={(id) => void handleListenStory(id)}
          />
        ))}
      </div>

      {anthologies.length > 0 && (
        <section style={{ display: 'grid', gap: '0.85rem', marginTop: '0.5rem' }}>
          <h2 className="section-heading" style={{ margin: 0 }}>Tuyển tập có góp mặt chuyên mục này</h2>
          <div className="grid-2">
            {anthologies.map((ant) => (
              <Link
                key={ant.id}
                to={`/anthology/${ant.slug}`}
                className="anthology-card"
                style={{ borderLeftColor: ant.accentTone }}
              >
                <strong>{ant.title}</strong>
                <span style={{ fontSize: '0.88rem', color: 'var(--ink-secondary)' }}>{ant.subtitle}</span>
              </Link>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
