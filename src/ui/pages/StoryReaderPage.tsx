import {
  ArrowLeft,
  ArrowRight,
  Bookmark,
  Check,
  CheckCircle2,
  Clock,
  Download,
  ExternalLink,
  Headphones,
  Highlighter,
  List,
  Maximize2,
  Minimize2,
  RotateCcw,
  Trash2,
  Type,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { resolveReadingStatus } from '../../domain/reading/readingStateEngine.ts';
import type {
  AnthologyV2,
  AssetRecord,
  CategoryV2,
  LessonProgress,
  StoryV2,
  UserNote,
  UserPreferences,
} from '../../domain/schemas/index.ts';
import { audioEngine } from '../../infrastructure/audioEngine.ts';
import { contentClient, type StoryV2Summary } from '../../infrastructure/contentClient.ts';
import { DEFAULT_PREFERENCES, ensureDefaultLocalState, getUserPreferences, kvDb, saveUserPreferences } from '../../infrastructure/db.ts';
import { downloadV2StoryOffline } from '../../infrastructure/offlineManager.ts';
import { markReadManual, markUnreadManual, saveReadingProgress, toggleContentReadAgain } from '../../infrastructure/readingStateStore.ts';
import { SIMULATION_CATALOG } from '../../simulations/catalog.ts';
import { FigureLightbox } from '../components/FigureLightbox.tsx';
import { ReadingStatusBadge } from '../components/ReadingStatusBadge.tsx';
import { DisplayLatex, RichTextRenderer } from '../components/RichTextRenderer.tsx';
import { SimulationStage } from '../components/SimulationStage.tsx';
import { formatLabelVi } from '../components/storyLabels.ts';
import { StoryCard } from '../components/StoryCard.tsx';

export function StoryReaderPage() {
  const { slugOrId } = useParams<{ slugOrId: string }>();
  const [searchParams] = useSearchParams();
  const requestedAnthologySlug = searchParams.get('anthology');

  const [story, setStory] = useState<StoryV2 | null>(null);
  const [category, setCategory] = useState<CategoryV2 | null>(null);
  const [categoriesById, setCategoriesById] = useState<Map<string, CategoryV2>>(new Map());
  const [allStories, setAllStories] = useState<StoryV2Summary[]>([]);
  const [anthologies, setAnthologies] = useState<AnthologyV2[]>([]);
  const [assetsById, setAssetsById] = useState<Map<string, AssetRecord>>(new Map());
  const [progress, setProgress] = useState<LessonProgress | undefined>(undefined);
  const [notes, setNotes] = useState<UserNote[]>([]);
  const [prefs, setPrefs] = useState<UserPreferences>(DEFAULT_PREFERENCES);

  const [bookmarked, setBookmarked] = useState(false);
  const [offlineSaved, setOfflineSaved] = useState(false);
  const [offlineBusy, setOfflineBusy] = useState(false);
  const [aaOpen, setAaOpen] = useState(false);
  const [tocOpen, setTocOpen] = useState(false);
  const [zenMode, setZenMode] = useState(false);
  const [scrollPct, setScrollPct] = useState(0);

  const [selectedSnippet, setSelectedSnippet] = useState('');
  const [pendingHighlightQuote, setPendingHighlightQuote] = useState('');
  const [noteInput, setNoteInput] = useState('');
  const [editingNoteId, setEditingNoteId] = useState<string | null>(null);
  const [editingNoteText, setEditingNoteText] = useState('');

  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const proseRef = useRef<HTMLDivElement | null>(null);
  const maxScrollRef = useRef(0);
  const lastSavedAtRef = useRef(Date.now());
  const prefsRef = useRef(prefs);
  prefsRef.current = prefs;

  const simById = useMemo(() => new Map(SIMULATION_CATALOG.map((s) => [s.id, s])), []);

  useEffect(() => {
    return () => {
      document.documentElement.removeAttribute('data-zen-mode');
    };
  }, []);

  useEffect(() => {
    let active = true;
    const load = async () => {
      if (!slugOrId) return;
      setLoading(true);
      setErrorMsg(null);
      setSelectedSnippet('');
      setPendingHighlightQuote('');
      maxScrollRef.current = 0;

      try {
        await ensureDefaultLocalState();
        const [loaded, v2Idx, registries, userPrefs] = await Promise.all([
          contentClient.getV2StoryBySlugOrId(slugOrId),
          contentClient.getV2Index(),
          contentClient.getRegistries(),
          getUserPreferences(),
        ]);
        if (!active) return;

        if (!loaded) {
          setStory(null);
          setLoading(false);
          return;
        }

        const st = loaded.story;
        setStory(st);
        setCategory(loaded.category);
        setCategoriesById(new Map(v2Idx.categories.map((c) => [c.id, c])));
        setAllStories(v2Idx.stories);
        setAnthologies(v2Idx.anthologies);
        setAssetsById(new Map(registries.assets.map((a) => [a.assetId, a])));
        setPrefs(userPrefs);

        const [progRow, bmRow, packRow, storyNotes] = await Promise.all([
          kvDb.progress.get(st.id),
          kvDb.bookmarks.get(st.id),
          kvDb.offlinePacks.get(`story:${st.id}`),
          kvDb.notes.where('lessonId').equals(st.id).toArray(),
        ]);
        if (!active) return;
        setProgress(progRow);
        setBookmarked(Boolean(bmRow));
        setOfflineSaved(Boolean(packRow));
        setNotes(storyNotes.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)));

        maxScrollRef.current = progRow?.scrollRatio ?? 0;
        const openedProg = await saveReadingProgress({
          contentId: st.id,
          contentType: 'story',
          layer: 'quick',
          scrollRatio: progRow?.scrollRatio ?? 0.02,
          deltaActiveSeconds: 1,
          contentRevision: st.version,
          autoMarkRead: userPrefs.autoMarkRead,
        });
        if (active) setProgress(openedProg);
      } catch (err) {
        if (active) setErrorMsg(err instanceof Error ? err.message : 'Không tải được câu chuyện.');
      } finally {
        if (active) setLoading(false);
      }
    };
    void load();
    return () => {
      active = false;
    };
  }, [slugOrId]);

  useEffect(() => {
    if (!story) return;
    let timer: ReturnType<typeof setTimeout> | null = null;
    const onScroll = () => {
      const docHeight = document.documentElement.scrollHeight - window.innerHeight;
      const ratio = docHeight > 40 ? Math.min(1, Math.max(0, window.scrollY / docHeight)) : 1;
      setScrollPct(Math.round(ratio * 100));
      if (ratio > maxScrollRef.current) {
        maxScrollRef.current = ratio;
      }
      if (timer) clearTimeout(timer);
      timer = setTimeout(() => {
        const now = Date.now();
        const deltaSec = Math.max(1, Math.round((now - lastSavedAtRef.current) / 1000));
        lastSavedAtRef.current = now;
        void saveReadingProgress({
          contentId: story.id,
          contentType: 'story',
          layer: 'quick',
          scrollRatio: maxScrollRef.current,
          deltaActiveSeconds: Math.min(deltaSec, 60),
          contentRevision: story.version,
          autoMarkRead: prefsRef.current.autoMarkRead,
        }).then(setProgress);
      }, 650);
    };

    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      if (timer) clearTimeout(timer);
    };
  }, [story]);

  const applyReaderPatch = useCallback(async (patch: Partial<UserPreferences>) => {
    const next = await saveUserPreferences(patch);
    setPrefs(next);
    if (patch.theme) {
      document.documentElement.setAttribute('data-theme', patch.theme === 'system' ? 'light' : patch.theme);
      if (patch.theme === 'paper') document.documentElement.setAttribute('data-reader-surface', 'sepia');
      else document.documentElement.setAttribute('data-reader-surface', 'default');
      window.dispatchEvent(new CustomEvent('kv:theme-changed', { detail: patch.theme }));
    }
    if (patch.readerFontFamily) {
      document.documentElement.setAttribute('data-reader-font', patch.readerFontFamily);
    }
    if (patch.fontSize) {
      document.documentElement.setAttribute('data-font-size', patch.fontSize);
    }
    if (patch.readerLineHeight) {
      document.documentElement.setAttribute('data-reader-lh', patch.readerLineHeight);
    }
    if (patch.readerWidth) {
      document.documentElement.setAttribute('data-reader-width', patch.readerWidth);
    }
  }, []);

  const handleToggleZen = () => {
    const next = !zenMode;
    setZenMode(next);
    if (next) document.documentElement.setAttribute('data-zen-mode', 'true');
    else document.documentElement.removeAttribute('data-zen-mode');
  };

  const handleSelectionCapture = () => {
    const sel = window.getSelection();
    const raw = sel?.toString().replace(/\s+/g, ' ').trim() ?? '';
    if (raw.length >= 6 && raw.length <= 500) {
      setSelectedSnippet(raw);
    }
  };

  const saveNoteOrHighlight = async (highlightText: string | undefined, noteText: string) => {
    if (!story) return;
    const now = new Date().toISOString();
    const entry: UserNote = {
      id: `note-${Date.now()}`,
      lessonId: story.id,
      ...(highlightText ? { highlightText } : {}),
      noteText: noteText.trim() || 'Đoạn đánh dấu nổi bật',
      createdAt: now,
      updatedAt: now,
    };
    await kvDb.notes.put(entry);
    setNotes((prev) => [entry, ...prev]);
    setSelectedSnippet('');
    setPendingHighlightQuote('');
    setNoteInput('');
    window.getSelection()?.removeAllRanges();
  };

  const handleDeleteNote = async (noteId: string) => {
    await kvDb.notes.delete(noteId);
    setNotes((prev) => prev.filter((n) => n.id !== noteId));
  };

  const handleSaveEditedNote = async (note: UserNote) => {
    const cleaned = editingNoteText.trim();
    if (!cleaned) return;
    const updated: UserNote = { ...note, noteText: cleaned, updatedAt: new Date().toISOString() };
    await kvDb.notes.put(updated);
    setNotes((prev) => prev.map((n) => (n.id === note.id ? updated : n)));
    setEditingNoteId(null);
    setEditingNoteText('');
  };

  const highlightTerms = useMemo(
    () => notes.map((n) => n.highlightText).filter((t): t is string => Boolean(t)),
    [notes],
  );

  const subheadings = useMemo(
    () => (story ? story.blocks.filter((b): b is Extract<typeof b, { type: 'subheading' }> => b.type === 'subheading') : []),
    [story],
  );

  const activeAnthology = useMemo(() => {
    if (!story) return null;
    if (requestedAnthologySlug) {
      return anthologies.find((a) => a.slug === requestedAnthologySlug || a.id === requestedAnthologySlug) ?? null;
    }
    const firstId = story.anthologyIds[0];
    return firstId ? anthologies.find((a) => a.id === firstId) ?? null : null;
  }, [story, anthologies, requestedAnthologySlug]);

  const anthologyNeighbors = useMemo(() => {
    if (!story || !activeAnthology) return { prev: null, next: null, index: -1 };
    const idx = activeAnthology.storyIds.indexOf(story.id);
    if (idx === -1) return { prev: null, next: null, index: -1 };
    const prevId = idx > 0 ? activeAnthology.storyIds[idx - 1] : undefined;
    const nextId = idx + 1 < activeAnthology.storyIds.length ? activeAnthology.storyIds[idx + 1] : undefined;
    return {
      prev: prevId ? allStories.find((s) => s.id === prevId) ?? null : null,
      next: nextId ? allStories.find((s) => s.id === nextId) ?? null : null,
      index: idx,
    };
  }, [story, activeAnthology, allStories]);

  const relatedStories = useMemo(() => {
    if (!story) return [];
    const byId = new Map(allStories.map((s) => [s.id, s]));
    const picked = story.relatedStoryIds.map((id) => byId.get(id)).filter((s): s is StoryV2Summary => Boolean(s));
    if (picked.length > 0) return picked.slice(0, 4);
    return allStories.filter((s) => s.categoryId === story.categoryId && s.id !== story.id).slice(0, 3);
  }, [story, allStories]);

  if (loading) {
    return <div className="surface-panel" role="status">Đang mở câu chuyện...</div>;
  }

  if (errorMsg || !story) {
    return (
      <div className="surface-panel" style={{ display: 'grid', gap: '0.75rem' }}>
        <h1 className="page-title">{errorMsg ? 'Lỗi tải bài viết' : 'Không tìm thấy câu chuyện'}</h1>
        <p style={{ margin: 0, color: 'var(--ink-secondary)' }}>{errorMsg ?? 'Đường dẫn câu chuyện chưa tồn tại.'}</p>
        <Link to="/" className="btn btn-sm" style={{ width: 'fit-content' }}>
          Quay về Trang chủ
        </Link>
      </div>
    );
  }

  const heroAsset = story.heroAssetId ? assetsById.get(story.heroAssetId) : undefined;
  const isRead = resolveReadingStatus(progress) === 'read';
  const resolvedTheme = prefs.theme === 'paper' || prefs.readerSurface === 'sepia' ? 'paper' : prefs.theme === 'dark' ? 'dark' : 'light';

  return (
    <article className="reader-shell" style={{ display: 'grid', gap: '1.25rem' }}>
      <div className="reading-progress-bar" style={{ width: `${scrollPct}%` }} aria-hidden="true" />

      {/* Compact Sticky Reader Toolbar */}
      <div className="reader-toolbar-sticky" role="toolbar" aria-label="Công cụ trình đọc">
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', flexWrap: 'wrap' }}>
          {category && (
            <Link to={`/category/${category.slug}`} className="btn btn-sm btn-ghost">
              <ArrowLeft size={15} aria-hidden="true" />
              <span>{category.shortLabel}</span>
            </Link>
          )}
          <button
            type="button"
            className="btn btn-sm btn-primary"
            onClick={() => void audioEngine.playStory(story)}
          >
            <Headphones size={15} aria-hidden="true" />
            <span>Nghe</span>
          </button>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', flexWrap: 'wrap' }}>
          <button
            type="button"
            className="btn btn-sm"
            aria-expanded={aaOpen}
            aria-label="Cài đặt chữ và nền đọc Aa"
            onClick={() => setAaOpen((o) => !o)}
          >
            <Type size={15} aria-hidden="true" />
            <span>Aa</span>
          </button>

          {subheadings.length > 0 && (
            <button
              type="button"
              className="btn btn-sm"
              aria-expanded={tocOpen}
              onClick={() => setTocOpen((o) => !o)}
            >
              <List size={15} aria-hidden="true" />
              <span>Mục lục</span>
            </button>
          )}

          <button
            type="button"
            className="btn btn-sm"
            aria-pressed={bookmarked}
            onClick={async () => {
              if (bookmarked) {
                await kvDb.bookmarks.delete(story.id);
                setBookmarked(false);
              } else {
                await kvDb.bookmarks.put({ id: story.id, kind: 'story', updatedAt: new Date().toISOString() });
                setBookmarked(true);
              }
            }}
          >
            <Bookmark size={15} aria-hidden="true" />
            <span>{bookmarked ? 'Đã lưu' : 'Lưu'}</span>
          </button>

          <button
            type="button"
            className="btn btn-sm"
            disabled={offlineBusy}
            onClick={async () => {
              setOfflineBusy(true);
              try {
                await downloadV2StoryOffline(story);
                setOfflineSaved(true);
              } finally {
                setOfflineBusy(false);
              }
            }}
          >
            {offlineSaved ? <Check size={15} aria-hidden="true" /> : <Download size={15} aria-hidden="true" />}
            <span>{offlineSaved ? 'Đã tải Offline' : offlineBusy ? 'Đang lưu...' : 'Offline'}</span>
          </button>

          <button
            type="button"
            className="btn btn-sm btn-ghost"
            aria-pressed={zenMode}
            aria-label={zenMode ? 'Thoát chế độ toàn màn hình' : 'Đọc toàn màn hình'}
            title={zenMode ? 'Thoát toàn màn hình' : 'Toàn màn hình'}
            onClick={handleToggleZen}
          >
            {zenMode ? <Minimize2 size={15} aria-hidden="true" /> : <Maximize2 size={15} aria-hidden="true" />}
          </button>
        </div>
      </div>

      {/* Aa Typography & Theme Popover */}
      {aaOpen && (
        <section className="aa-popover" aria-label="Tùy chỉnh trình đọc">
          <div style={{ display: 'grid', gap: '0.45rem' }}>
            <strong style={{ fontSize: '0.86rem' }}>Nền đọc</strong>
            <div className="chip-row">
              {([
                { id: 'light', label: 'Sáng Ngà' },
                { id: 'paper', label: 'Giấy ấm' },
                { id: 'dark', label: 'Tối Mực sâu' },
              ] as const).map((t) => (
                <button
                  key={t.id}
                  type="button"
                  className="chip"
                  aria-pressed={resolvedTheme === t.id}
                  onClick={() => void applyReaderPatch({ theme: t.id, readerSurface: t.id === 'paper' ? 'sepia' : 'default' })}
                >
                  {t.label}
                </button>
              ))}
            </div>
          </div>

          <div style={{ display: 'grid', gap: '0.45rem' }}>
            <strong style={{ fontSize: '0.86rem' }}>Kiểu chữ</strong>
            <div className="chip-row">
              {([
                { id: 'editorial_serif', label: 'Newsreader' },
                { id: 'book_serif', label: 'Lora' },
                { id: 'sans', label: 'Be Vietnam Pro' },
              ] as const).map((f) => (
                <button
                  key={f.id}
                  type="button"
                  className="chip"
                  aria-pressed={(prefs.readerFontFamily ?? 'editorial_serif') === f.id}
                  onClick={() => void applyReaderPatch({ readerFontFamily: f.id })}
                >
                  {f.label}
                </button>
              ))}
            </div>
          </div>

          <div style={{ display: 'grid', gap: '0.45rem' }}>
            <strong style={{ fontSize: '0.86rem' }}>Cỡ chữ & Giãn dòng</strong>
            <div className="chip-row">
              {(['sm', 'md', 'lg', 'xl'] as const).map((sz) => (
                <button
                  key={sz}
                  type="button"
                  className="chip"
                  aria-pressed={prefs.fontSize === sz}
                  onClick={() => void applyReaderPatch({ fontSize: sz })}
                >
                  {sz.toUpperCase()}
                </button>
              ))}
              {([
                { id: 'compact', label: 'Gọn' },
                { id: 'comfortable', label: 'Thoáng' },
                { id: 'airy', label: 'Rộng' },
              ] as const).map((lh) => (
                <button
                  key={lh.id}
                  type="button"
                  className="chip"
                  aria-pressed={(prefs.readerLineHeight ?? 'comfortable') === lh.id}
                  onClick={() => void applyReaderPatch({ readerLineHeight: lh.id })}
                >
                  Dòng {lh.label}
                </button>
              ))}
              <button
                type="button"
                className="chip"
                aria-pressed={(prefs.readerWidth ?? 'standard') === 'wide'}
                onClick={() => void applyReaderPatch({ readerWidth: prefs.readerWidth === 'wide' ? 'standard' : 'wide' })}
              >
                Khung {prefs.readerWidth === 'wide' ? 'rộng' : 'tiêu chuẩn'}
              </button>
            </div>
          </div>
        </section>
      )}

      {/* Optional Table of Contents */}
      {tocOpen && subheadings.length > 0 && (
        <nav className="surface-panel" aria-label="Mục lục câu chuyện">
          <strong style={{ display: 'block', marginBottom: '0.5rem', fontSize: '0.92rem' }}>Trong câu chuyện này</strong>
          <ul style={{ margin: 0, paddingLeft: '1.25rem', display: 'grid', gap: '0.35rem' }}>
            {subheadings.map((sh) => (
              <li key={sh.id}>
                <a href={`#${sh.id}`} onClick={() => setTocOpen(false)}>{sh.text}</a>
              </li>
            ))}
          </ul>
        </nav>
      )}

      {/* Editorial Header */}
      <header style={{ display: 'grid', gap: '0.55rem' }}>
        <div className="story-meta-line">
          {category && (
            <Link
              to={`/category/${category.slug}`}
              className="badge"
              style={{ color: 'var(--ink-primary)', textDecoration: 'none', gap: '6px' }}
            >
              <span aria-hidden="true" style={{ width: '8px', height: '8px', borderRadius: '999px', background: category.accentColor, flexShrink: 0 }} />
              <span>{category.title}</span>
            </Link>
          )}
          <span className="badge">{formatLabelVi(story.format)}</span>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
            <Clock size={14} aria-hidden="true" />
            <span>{story.readingMinutes} phút đọc ({story.wordCount} từ)</span>
          </span>
          <ReadingStatusBadge progress={progress} currentRevision={story.version} compact />
        </div>

        <h1 className="story-hero-title">{story.title}</h1>
        <p className="story-dek">{story.dek}</p>

        {activeAnthology && anthologyNeighbors.index >= 0 && (
          <div style={{ fontSize: '0.86rem', color: 'var(--ink-secondary)' }}>
            Chương {anthologyNeighbors.index + 1}/{activeAnthology.storyIds.length} trong tuyển tập{' '}
            <Link to={`/anthology/${activeAnthology.slug}`} style={{ fontWeight: 600 }}>
              {activeAnthology.title}
            </Link>
          </div>
        )}
      </header>

      {/* Hero Visual Figure */}
      {heroAsset && <FigureLightbox asset={heroAsset} />}

      {/* What If Assumptions Transparency Panel */}
      {story.whatIfAssumptions && (
        <aside className="notice-box" aria-label="Giả định kiểm chứng cho kịch bản Nếu như">
          <strong style={{ display: 'block', marginBottom: '0.4rem', color: 'var(--ink-primary)' }}>
            Thiết lập kịch bản giả tưởng
          </strong>
          <div style={{ display: 'grid', gap: '0.35rem', fontSize: '0.9rem' }}>
            <div>
              <strong>Giả định thay đổi:</strong> {story.whatIfAssumptions.changed.join('; ')}
            </div>
            <div>
              <strong>Quy luật giữ nguyên:</strong> {story.whatIfAssumptions.unchanged.join('; ')}
            </div>
            {story.whatIfAssumptions.magnitudeNote && (
              <div>
                <strong>Ước lượng độ lớn:</strong> {story.whatIfAssumptions.magnitudeNote}
              </div>
            )}
            <div>
              <strong>Giới hạn mô hình:</strong> {story.whatIfAssumptions.limits}
            </div>
          </div>
        </aside>
      )}

      {/* Selection Highlight Action Bar */}
      {selectedSnippet && (
        <div className="selection-popover-bar" role="region" aria-label="Tác vụ đoạn văn vừa chọn">
          <span style={{ fontStyle: 'italic', maxWidth: '48ch', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
            "{selectedSnippet}"
          </span>
          <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap' }}>
            <button
              type="button"
              className="btn btn-sm btn-primary"
              onClick={() => void saveNoteOrHighlight(selectedSnippet, 'Đoạn tô sáng')}
            >
              <Highlighter size={14} aria-hidden="true" />
              <span>Tô sáng</span>
            </button>
            <button
              type="button"
              className="btn btn-sm"
              onClick={() => {
                setPendingHighlightQuote(selectedSnippet);
                setSelectedSnippet('');
                document.getElementById('story-note-composer')?.scrollIntoView({ behavior: 'smooth' });
              }}
            >
              <span>Lưu kèm ghi chú</span>
            </button>
            <button
              type="button"
              className="btn btn-sm btn-ghost"
              onClick={() => setSelectedSnippet('')}
            >
              Đóng
            </button>
          </div>
        </div>
      )}

      {/* Story Prose & Interactive Blocks */}
      <div
        ref={proseRef}
        className="reader-prose"
        onMouseUp={handleSelectionCapture}
        onKeyUp={handleSelectionCapture}
        onTouchEnd={handleSelectionCapture}
      >
        {story.blocks.map((block) => {
          if (block.type === 'subheading') {
            return (
              <h2 key={block.id} id={block.id}>
                {block.text}
              </h2>
            );
          }
          if (block.type === 'paragraph') {
            return (
              <p key={block.id}>
                <RichTextRenderer text={block.text} highlights={highlightTerms} />
              </p>
            );
          }
          if (block.type === 'callout') {
            return (
              <aside key={block.id} className="callout-editorial">
                {block.title && (
                  <strong style={{ display: 'block', marginBottom: '0.35rem', color: 'var(--ink-primary)' }}>
                    {block.title}
                  </strong>
                )}
                <RichTextRenderer text={block.text} highlights={highlightTerms} />
              </aside>
            );
          }
          if (block.type === 'figure') {
            const figAsset = assetsById.get(block.assetId);
            if (!figAsset) return null;
            return (
              <div key={block.id}>
                <FigureLightbox asset={{ ...figAsset, captionVi: block.captionVi }} />
              </div>
            );
          }
          if (block.type === 'deeper_note') {
            return (
              <details key={block.id} className="deeper-note-details">
                <summary>{block.title}</summary>
                <div style={{ marginTop: '0.75rem', fontSize: '0.96rem', lineHeight: 1.7 }}>
                  <RichTextRenderer text={block.text} highlights={highlightTerms} />
                  {block.formulaLatex && <DisplayLatex tex={block.formulaLatex} />}
                </div>
              </details>
            );
          }
          if (block.type === 'simulation') {
            const spec = simById.get(block.simulationId);
            if (!spec) return null;
            return (
              <section key={block.id} style={{ margin: '1.5rem 0' }} aria-label={`Mô phỏng: ${spec.title}`}>
                <SimulationStage spec={spec} />
                <p style={{ fontSize: '0.86rem', color: 'var(--ink-secondary)', marginTop: '0.45rem' }}>
                  {block.captionVi}
                </p>
              </section>
            );
          }
          return null;
        })}
      </div>

      {/* Epistemic Guardrail Note */}
      {story.epistemicNote && (
        <aside className="notice-box notice-warning" aria-label="Lưu ý giới hạn bằng chứng">
          <strong style={{ display: 'block', marginBottom: '0.3rem' }}>Giới hạn bằng chứng và diễn giải</strong>
          <span>{story.epistemicNote}</span>
        </aside>
      )}

      {/* Calm Reading State Controls */}
      <section
        className="surface-panel"
        style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: '0.75rem' }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
          <ReadingStatusBadge progress={progress} currentRevision={story.version} />
        </div>
        <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
          {!isRead ? (
            <button
              type="button"
              className="btn btn-sm btn-primary"
              onClick={() =>
                void markReadManual({
                  contentId: story.id,
                  contentType: 'story',
                  layer: 'quick',
                  contentRevision: story.version,
                }).then(setProgress)
              }
            >
              <CheckCircle2 size={15} aria-hidden="true" />
              <span>Đánh dấu đã đọc</span>
            </button>
          ) : (
            <>
              <button
                type="button"
                className="btn btn-sm"
                onClick={() =>
                  void toggleContentReadAgain(story.id).then(setProgress)
                }
              >
                <RotateCcw size={15} aria-hidden="true" />
                <span>{progress?.readAgain ? 'Bỏ đánh dấu đọc lại' : 'Muốn đọc lại'}</span>
              </button>
              <button
                type="button"
                className="btn btn-sm btn-ghost"
                onClick={() =>
                  void markUnreadManual({ contentId: story.id, contentType: 'story' }).then(setProgress)
                }
              >
                Đánh dấu chưa đọc
              </button>
            </>
          )}
        </div>
      </section>

      {/* Collapsible Verified Sources & Editorial Quality Drawer */}
      <details className="surface-panel">
        <summary style={{ cursor: 'pointer', fontWeight: 600 }}>
          Nguồn kiểm chứng khoa học ({story.sources.length} tài liệu | Điểm thẩm định {story.review.totalScore}/100)
        </summary>
        <div style={{ display: 'grid', gap: '0.75rem', marginTop: '0.85rem' }}>
          <div style={{ fontSize: '0.88rem', color: 'var(--ink-secondary)' }}>
            <div><strong>Ghi chú kiểm chứng ({story.review.checkedDate}):</strong> {story.review.factCheckNotes}</div>
            <div style={{ marginTop: '0.25rem' }}><strong>Bằng chứng đối chiếu:</strong> {story.review.evidenceNotes}</div>
          </div>
          <ul style={{ margin: 0, paddingLeft: '1.25rem', display: 'grid', gap: '0.5rem' }}>
            {story.sources.map((src, i) => (
              <li key={i} style={{ fontSize: '0.88rem' }}>
                <a href={src.url} target="_blank" rel="noopener noreferrer" style={{ fontWeight: 600, display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                  <span>{src.title}</span>
                  <ExternalLink size={12} aria-hidden="true" />
                </a>{' '}
                <span style={{ color: 'var(--ink-muted)' }}>({src.organization}, {src.year})</span>
                <div style={{ color: 'var(--ink-secondary)', marginTop: '2px' }}>{src.claimNote}</div>
              </li>
            ))}
          </ul>
        </div>
      </details>

      {/* Personal Highlights & Notes Panel */}
      <section id="story-note-composer" className="surface-panel" style={{ display: 'grid', gap: '0.85rem' }}>
        <h2 style={{ margin: 0, fontSize: '1.05rem' }}>Tô sáng và ghi chú riêng ({notes.length})</h2>
        <p style={{ margin: 0, fontSize: '0.84rem', color: 'var(--ink-muted)' }}>
          Bôi đen bất kỳ đoạn văn nào trong bài để tô sáng ngay trên trang, hoặc tự viết suy nghĩ của bạn bên dưới. Mọi ghi chú chỉ lưu trên thiết bị này.
        </p>

        {pendingHighlightQuote && (
          <div className="notice-box" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.5rem' }}>
            <span style={{ fontStyle: 'italic' }}>Trích đoạn: "{pendingHighlightQuote}"</span>
            <button type="button" className="btn btn-sm btn-ghost" onClick={() => setPendingHighlightQuote('')}>
              Bỏ trích
            </button>
          </div>
        )}

        <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
          <input
            type="text"
            className="input"
            aria-label="Viết ghi chú cá nhân cho câu chuyện này"
            placeholder="Viết cảm nghĩ hoặc điều muốn nhớ..."
            value={noteInput}
            onChange={(e) => setNoteInput(e.target.value)}
            style={{ flex: '1 1 240px' }}
          />
          <button
            type="button"
            className="btn btn-primary"
            disabled={!noteInput.trim() && !pendingHighlightQuote}
            onClick={() => void saveNoteOrHighlight(pendingHighlightQuote || undefined, noteInput)}
          >
            Lưu ghi chú
          </button>
        </div>

        {notes.length > 0 && (
          <div className="editorial-list">
            {notes.map((n) => (
              <div key={n.id} className="editorial-row">
                {n.highlightText && (
                  <blockquote style={{ margin: 0, fontStyle: 'italic', color: 'var(--ink-secondary)', borderLeft: '3px solid var(--highlight-border)', paddingLeft: '0.65rem' }}>
                    "{n.highlightText}"
                  </blockquote>
                )}
                {editingNoteId === n.id ? (
                  <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                    <input
                      type="text"
                      className="input"
                      value={editingNoteText}
                      onChange={(e) => setEditingNoteText(e.target.value)}
                      style={{ flex: '1 1 200px' }}
                    />
                    <button type="button" className="btn btn-sm btn-primary" onClick={() => void handleSaveEditedNote(n)}>
                      Lưu lại
                    </button>
                    <button type="button" className="btn btn-sm" onClick={() => setEditingNoteId(null)}>
                      Hủy
                    </button>
                  </div>
                ) : (
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
                    <p style={{ margin: 0 }}>{n.noteText}</p>
                    <div style={{ display: 'flex', gap: '0.35rem' }}>
                      <button
                        type="button"
                        className="btn btn-sm btn-ghost"
                        onClick={() => {
                          setEditingNoteId(n.id);
                          setEditingNoteText(n.noteText);
                        }}
                      >
                        Sửa
                      </button>
                      <button
                        type="button"
                        className="btn btn-sm btn-ghost"
                        aria-label="Xóa ghi chú"
                        onClick={() => void handleDeleteNote(n.id)}
                      >
                        <Trash2 size={14} aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Anthology Chapter Navigation */}
      {activeAnthology && (anthologyNeighbors.prev || anthologyNeighbors.next) && (
        <nav className="surface-panel" aria-label="Điều hướng chương tuyển tập" style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.75rem' }}>
          {anthologyNeighbors.prev ? (
            <Link to={`/story/${anthologyNeighbors.prev.slug}?anthology=${activeAnthology.slug}`} className="btn btn-sm">
              <ArrowLeft size={15} aria-hidden="true" />
              <span>Chương trước: {anthologyNeighbors.prev.title}</span>
            </Link>
          ) : <span />}
          {anthologyNeighbors.next && (
            <Link to={`/story/${anthologyNeighbors.next.slug}?anthology=${activeAnthology.slug}`} className="btn btn-sm btn-primary">
              <span>Chương tiếp: {anthologyNeighbors.next.title}</span>
              <ArrowRight size={15} aria-hidden="true" />
            </Link>
          )}
        </nav>
      )}

      {/* Related Stories */}
      {relatedStories.length > 0 && (
        <section style={{ display: 'grid', gap: '0.85rem', marginTop: '0.5rem' }}>
          <h2 className="section-heading" style={{ margin: 0 }}>Nếu câu chuyện này khơi tò mò, đọc tiếp</h2>
          <div className="grid-2">
            {relatedStories.map((rel) => (
              <StoryCard
                key={rel.id}
                story={rel}
                category={categoriesById.get(rel.categoryId)}
              />
            ))}
          </div>
        </section>
      )}
    </article>
  );
}
