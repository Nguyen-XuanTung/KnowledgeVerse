import { ArrowLeft, Bookmark, Check, Download, Headphones } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { resolveReadingStatus } from '../../domain/reading/readingStateEngine.ts';
import type { AnthologyV2, CategoryV2, LessonProgress, StoryV2 } from '../../domain/schemas/index.ts';
import { audioEngine } from '../../infrastructure/audioEngine.ts';
import { contentClient, type StoryV2Summary } from '../../infrastructure/contentClient.ts';
import { ensureDefaultLocalState, kvDb } from '../../infrastructure/db.ts';
import { downloadAnthologyOffline } from '../../infrastructure/offlineManager.ts';
import { ReadingStatusBadge } from '../components/ReadingStatusBadge.tsx';
import { formatLabelVi } from '../components/storyLabels.ts';

export function AnthologyDetailPage() {
  const { slugOrId } = useParams<{ slugOrId: string }>();
  const [anthology, setAnthology] = useState<AnthologyV2 | null>(null);
  const [chapters, setChapters] = useState<StoryV2Summary[]>([]);
  const [categoriesById, setCategoriesById] = useState<Map<string, CategoryV2>>(new Map());
  const [progressById, setProgressById] = useState<Map<string, LessonProgress>>(new Map());
  const [bookmarked, setBookmarked] = useState(false);
  const [offlineSaved, setOfflineSaved] = useState(false);
  const [offlineBusy, setOfflineBusy] = useState(false);
  const [loading, setLoading] = useState(true);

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

        const ant = v2.anthologies.find((a) => a.slug === slugOrId || a.id === slugOrId) ?? null;
        setAnthology(ant);
        setCategoriesById(new Map(v2.categories.map((c) => [c.id, c])));
        setProgressById(new Map(progRows.map((p) => [p.lessonId, p])));

        if (ant) {
          const storyById = new Map(v2.stories.map((s) => [s.id, s]));
          setChapters(ant.storyIds.map((id) => storyById.get(id)).filter((s): s is StoryV2Summary => Boolean(s)));
          const [bm, pack] = await Promise.all([
            kvDb.bookmarks.get(ant.id),
            kvDb.offlinePacks.get(`anthology:${ant.id}`),
          ]);
          if (active) {
            setBookmarked(Boolean(bm));
            setOfflineSaved(Boolean(pack));
          }
        }
      } finally {
        if (active) setLoading(false);
      }
    };
    void load();
    return () => {
      active = false;
    };
  }, [slugOrId]);

  const loadFullChapterStories = async (): Promise<StoryV2[]> => {
    const loaded = await Promise.all(chapters.map((ch) => contentClient.getV2StoryBySlugOrId(ch.id)));
    return loaded.map((x) => x?.story).filter((s): s is StoryV2 => Boolean(s));
  };

  const handleListenAll = async () => {
    if (!anthology || chapters.length === 0) return;
    const fullStories = await loadFullChapterStories();
    const first = fullStories[0];
    if (first) {
      await audioEngine.playStory(first, {
        queue: fullStories,
        queueTitle: anthology.title,
      });
    }
  };

  const handleDownloadOffline = async () => {
    if (!anthology || offlineBusy) return;
    setOfflineBusy(true);
    try {
      const fullStories = await loadFullChapterStories();
      await downloadAnthologyOffline(anthology, fullStories);
      setOfflineSaved(true);
    } finally {
      setOfflineBusy(false);
    }
  };

  const handleToggleBookmark = async () => {
    if (!anthology) return;
    if (bookmarked) {
      await kvDb.bookmarks.delete(anthology.id);
      setBookmarked(false);
    } else {
      await kvDb.bookmarks.put({
        id: anthology.id,
        kind: 'anthology',
        updatedAt: new Date().toISOString(),
      });
      setBookmarked(true);
    }
  };

  if (loading) {
    return <div className="surface-panel" role="status">Đang tải tuyển tập...</div>;
  }

  if (!anthology) {
    return (
      <div className="surface-panel" style={{ display: 'grid', gap: '0.75rem' }}>
        <h1 className="page-title">Không tìm thấy tuyển tập</h1>
        <Link to="/anthologies" className="btn btn-sm" style={{ width: 'fit-content' }}>
          Quay lại Tuyển tập
        </Link>
      </div>
    );
  }

  const completedCount = chapters.filter((ch) => resolveReadingStatus(progressById.get(ch.id)) === 'read').length;

  return (
    <div style={{ display: 'grid', gap: '1.5rem' }}>
      <header
        className="magazine-hero"
        style={{ borderLeft: `5px solid ${anthology.accentTone}` }}
      >
        <div style={{ display: 'grid', gap: '0.65rem' }}>
          <Link to="/anthologies" className="btn btn-sm btn-ghost" style={{ width: 'fit-content', paddingLeft: 0 }}>
            <ArrowLeft size={15} aria-hidden="true" />
            <span>Tất cả tuyển tập</span>
          </Link>

          <div className="story-meta-line">
            <span className="badge">{chapters.length} chương</span>
            <span className="badge">{anthology.estimatedMinutes} phút đọc</span>
            {completedCount > 0 && (
              <span className="badge badge-success">Đã đọc {completedCount}/{chapters.length}</span>
            )}
          </div>

          <h1 className="page-title" style={{ margin: 0 }}>{anthology.title}</h1>
          <p className="story-dek">{anthology.subtitle}</p>
          <p style={{ margin: 0, color: 'var(--ink-secondary)', lineHeight: 1.65 }}>
            {anthology.editorialIntro}
          </p>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.6rem', marginTop: '0.4rem' }}>
            {chapters[0] && (
              <Link to={`/story/${chapters[0].slug}?anthology=${anthology.slug}`} className="btn btn-primary">
                Đọc từ chương 1
              </Link>
            )}
            <button type="button" className="btn" onClick={() => void handleListenAll()}>
              <Headphones size={16} aria-hidden="true" />
              <span>Nghe cả tuyển tập</span>
            </button>
            <button
              type="button"
              className="btn"
              onClick={() => void handleDownloadOffline()}
              disabled={offlineBusy}
            >
              {offlineSaved ? <Check size={16} aria-hidden="true" /> : <Download size={16} aria-hidden="true" />}
              <span>{offlineSaved ? 'Đã lưu Offline' : offlineBusy ? 'Đang tải...' : 'Lưu Offline trọn bộ'}</span>
            </button>
            <button
              type="button"
              className="btn"
              aria-pressed={bookmarked}
              onClick={() => void handleToggleBookmark()}
            >
              <Bookmark size={16} aria-hidden="true" />
              <span>{bookmarked ? 'Đã lưu' : 'Lưu tuyển tập'}</span>
            </button>
          </div>
        </div>
      </header>

      <section style={{ display: 'grid', gap: '0.5rem' }}>
        <h2 className="section-heading" style={{ margin: 0 }}>Mục lục chương</h2>
        <ol className="editorial-list" style={{ listStyle: 'none', padding: 0, margin: 0 }}>
          {chapters.map((ch, idx) => {
            const cat = categoriesById.get(ch.categoryId);
            const prog = progressById.get(ch.id);
            return (
              <li key={ch.id} className="editorial-row">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '0.75rem', flexWrap: 'wrap' }}>
                  <div style={{ display: 'grid', gap: '0.35rem', flex: '1 1 320px' }}>
                    <div className="story-meta-line">
                      <span className="badge">Chương {idx + 1}</span>
                      {cat && (
                        <span className="badge" style={{ color: 'var(--ink-primary)', gap: '6px' }}>
                          <span aria-hidden="true" style={{ width: '8px', height: '8px', borderRadius: '999px', background: cat.accentColor, flexShrink: 0 }} />
                          <span>{cat.shortLabel}</span>
                        </span>
                      )}
                      <span className="badge">{formatLabelVi(ch.format)}</span>
                      <span>{ch.readingMinutes} phút</span>
                      <ReadingStatusBadge progress={prog} compact />
                    </div>
                    <h3 style={{ margin: 0, fontFamily: 'var(--font-serif)', fontSize: '1.18rem' }}>
                      <Link
                        to={`/story/${ch.slug}?anthology=${anthology.slug}`}
                        style={{ color: 'var(--ink-primary)', textDecoration: 'none' }}
                      >
                        {ch.title}
                      </Link>
                    </h3>
                    <p style={{ margin: 0, fontSize: '0.9rem', color: 'var(--ink-secondary)' }}>{ch.dek}</p>
                  </div>
                  <Link
                    to={`/story/${ch.slug}?anthology=${anthology.slug}`}
                    className="btn btn-sm"
                  >
                    Đọc chương {idx + 1}
                  </Link>
                </div>
              </li>
            );
          })}
        </ol>
      </section>
    </div>
  );
}
