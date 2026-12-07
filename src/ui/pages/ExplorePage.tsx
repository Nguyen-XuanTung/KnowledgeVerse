import { Archive, ArrowRight, Compass, FlaskConical } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { resolveReadingStatus } from '../../domain/reading/readingStateEngine.ts';
import type { CategoryV2, LessonProgress, StoryFormat } from '../../domain/schemas/index.ts';
import { audioEngine } from '../../infrastructure/audioEngine.ts';
import { contentClient, type StoryV2Summary } from '../../infrastructure/contentClient.ts';
import { ensureDefaultLocalState, kvDb } from '../../infrastructure/db.ts';
import { StoryCard } from '../components/StoryCard.tsx';

export function ExplorePage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialFormat = (searchParams.get('format') as StoryFormat | null) ?? 'all';
  const [categories, setCategories] = useState<CategoryV2[]>([]);
  const [stories, setStories] = useState<StoryV2Summary[]>([]);
  const [progress, setProgress] = useState<LessonProgress[]>([]);
  const [formatFilter, setFormatFilter] = useState<'all' | StoryFormat>(initialFormat);
  const [selectedTopic, setSelectedTopic] = useState<string>('all');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    void ensureDefaultLocalState()
      .then(() => Promise.all([contentClient.getV2Index(), kvDb.progress.toArray()]))
      .then(([v2, prog]) => {
        if (!active) return;
        setCategories(v2.categories);
        setStories(v2.stories);
        setProgress(prog);
        setLoading(false);
      })
      .catch(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const categoryById = useMemo(() => new Map<string, CategoryV2>(categories.map((c) => [c.id, c])), [categories]);
  const progressById = useMemo(() => new Map(progress.map((p) => [p.lessonId, p])), [progress]);

  const countByCategory = useMemo(() => {
    const counts = new Map<string, { total: number; read: number }>();
    for (const s of stories) {
      const cur = counts.get(s.categoryId) ?? { total: 0, read: 0 };
      cur.total++;
      if (resolveReadingStatus(progressById.get(s.id)) === 'read') cur.read++;
      counts.set(s.categoryId, cur);
    }
    return counts;
  }, [stories, progressById]);

  const topTopics = useMemo(() => {
    const freq = new Map<string, number>();
    for (const s of stories) {
      for (const t of s.topics) {
        freq.set(t, (freq.get(t) ?? 0) + 1);
      }
    }
    return Array.from(freq.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 12)
      .map(([t]) => t);
  }, [stories]);

  const filteredStories = useMemo(() => {
    if (formatFilter === 'all' && selectedTopic === 'all') return [];
    return stories
      .filter((s) => {
        if (formatFilter !== 'all' && s.format !== formatFilter) return false;
        if (selectedTopic !== 'all' && !s.topics.includes(selectedTopic)) return false;
        return true;
      })
      .slice(0, 24);
  }, [stories, formatFilter, selectedTopic]);

  const handleListenStory = async (storyId: string) => {
    const loaded = await contentClient.getV2StoryBySlugOrId(storyId);
    if (loaded) await audioEngine.playStory(loaded.story);
  };

  if (loading) {
    return <div className="surface-panel" role="status">Đang tải 16 chuyên mục khám phá...</div>;
  }

  return (
    <div style={{ display: 'grid', gap: '2rem' }}>
      <header className="page-header" style={{ marginBottom: 0 }}>
        <div className="magazine-kicker">
          <Compass size={14} aria-hidden="true" />
          <span>Khám phá tri thức</span>
        </div>
        <h1 className="page-title">16 chuyên mục theo dòng tò mò tự nhiên</h1>
        <p className="page-subtitle">
          Không chia theo môn học hay lớp học cứng nhắc. Chọn bất kỳ cánh cửa nào bạn thấy hứng thú nhất ngay lúc này.
        </p>

        <div className="chip-row" style={{ marginTop: '1rem' }} role="group" aria-label="Lọc theo định dạng đọc">
          {([
            { id: 'all', label: 'Tất cả định dạng' },
            { id: 'quick_read', label: 'Đọc nhanh (2 phút)' },
            { id: 'story', label: 'Câu chuyện (3 đến 5 phút)' },
            { id: 'deep_explore', label: 'Khám phá sâu (6 đến 8 phút)' },
          ] as const).map((opt) => (
            <button
              key={opt.id}
              type="button"
              className="chip"
              aria-pressed={formatFilter === opt.id}
              onClick={() => {
                setFormatFilter(opt.id);
                if (opt.id === 'all') searchParams.delete('format');
                else searchParams.set('format', opt.id);
                setSearchParams(searchParams);
              }}
            >
              {opt.label}
            </button>
          ))}
        </div>

        {topTopics.length > 0 && (
          <div className="chip-row" style={{ marginTop: '0.6rem' }} role="group" aria-label="Chủ đề liên ngành">
            <button
              type="button"
              className="chip"
              aria-pressed={selectedTopic === 'all'}
              onClick={() => setSelectedTopic('all')}
            >
              Mọi chủ đề
            </button>
            {topTopics.map((topic) => (
              <button
                key={topic}
                type="button"
                className="chip"
                aria-pressed={selectedTopic === topic}
                onClick={() => setSelectedTopic(topic)}
              >
                {topic}
              </button>
            ))}
          </div>
        )}
      </header>

      {/* Filtered Story Results if filter active */}
      {filteredStories.length > 0 && (
        <section style={{ display: 'grid', gap: '0.9rem' }}>
          <div className="section-heading">
            <span>Kết quả lọc ({filteredStories.length} câu chuyện)</span>
            <button
              type="button"
              className="btn btn-sm btn-ghost"
              onClick={() => {
                setFormatFilter('all');
                setSelectedTopic('all');
                searchParams.delete('format');
                setSearchParams(searchParams);
              }}
            >
              Bỏ lọc
            </button>
          </div>
          <div className="grid-2">
            {filteredStories.map((st) => (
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

      {/* 16 Curiosity Categories Grid */}
      <section style={{ display: 'grid', gap: '1rem' }}>
        <h2 className="section-heading" style={{ margin: 0 }}>
          <span>Tất cả 16 chuyên mục</span>
        </h2>
        <div className="grid-2">
          {categories.map((cat) => {
            const c = countByCategory.get(cat.id) ?? { total: 0, read: 0 };
            return (
              <Link
                key={cat.id}
                to={`/category/${cat.slug}`}
                className="category-tile"
                style={{ borderTopColor: cat.accentColor }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.5rem' }}>
                  <span style={{ fontSize: '0.78rem', fontWeight: 700, color: 'var(--ink-secondary)' }}>
                    Chuyên mục {cat.order}
                  </span>
                  <span className="badge tabular-nums">
                    {c.total} bài{c.read > 0 ? ` | Đã đọc ${c.read}` : ''}
                  </span>
                </div>
                <strong style={{ fontFamily: 'var(--font-serif)', fontSize: '1.22rem', color: 'var(--ink-primary)' }}>
                  {cat.title}
                </strong>
                <p style={{ margin: 0, fontSize: '0.9rem', color: 'var(--ink-secondary)', lineHeight: 1.55 }}>
                  {cat.tagline}
                </p>
                <div style={{ display: 'inline-flex', alignItems: 'center', gap: '5px', fontSize: '0.84rem', fontWeight: 600, color: 'var(--accent-primary)', marginTop: '0.25rem' }}>
                  <span>Vào chuyên mục</span>
                  <ArrowRight size={14} aria-hidden="true" />
                </div>
              </Link>
            );
          })}
        </div>
      </section>

      {/* Secondary Archive & Simulation Tools */}
      <section className="surface-panel" style={{ display: 'grid', gap: '0.85rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontWeight: 600 }}>
          <FlaskConical size={18} aria-hidden="true" style={{ color: 'var(--accent-primary)' }} />
          <span>Phòng mô phỏng và Kho lưu trữ phiên bản 1.x</span>
        </div>
        <p style={{ margin: 0, fontSize: '0.9rem', color: 'var(--ink-secondary)' }}>
          Toàn bộ phòng thí nghiệm mô phỏng trực quan và kho học liệu nền 1.x vẫn được giữ nguyên vẹn để tra cứu khi bạn cần.
        </p>
        <div className="chip-row">
          <Link to="/labs" className="chip">Phòng mô phỏng tương tác (60+)</Link>
          <Link to="/what-if" className="chip">Kho Nếu như 1.x</Link>
          <Link to="/timelines" className="chip">Dòng thời gian</Link>
          <Link to="/maps" className="chip">Bản đồ chuyên đề</Link>
          <Link to="/graph" className="chip">Đồ thị khái niệm</Link>
          <Link to="/myths" className="chip">Kho Hiểu lầm 1.x</Link>
          <Link to="/questions" className="chip">Câu hỏi lớn 1.x</Link>
          <Link to="/videos" className="chip">Video chọn lọc</Link>
          <Link to="/paths" className="chip">
            <Archive size={13} aria-hidden="true" />
            <span>Kho giáo trình nền 1.x</span>
          </Link>
        </div>
      </section>
    </div>
  );
}
