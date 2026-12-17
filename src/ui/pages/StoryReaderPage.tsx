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
} from 'lucide-react';
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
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
  VideoRecord,
} from '../../domain/schemas/index.ts';
import { audioEngine } from '../../infrastructure/audioEngine.ts';
import { contentClient, isContentUnavailableOffline, type StoryV2Summary } from '../../infrastructure/contentClient.ts';
import { DEFAULT_PREFERENCES, getUserPreferences, kvDb, saveUserPreferences } from '../../infrastructure/db.ts';
import { downloadV2StoryOffline, isOfflinePackAvailable } from '../../infrastructure/offlineManager.ts';
import { markReadManual, markUnreadManual, saveReadingProgress, toggleContentReadAgain } from '../../infrastructure/readingStateStore.ts';
import { FigureLightbox } from '../components/FigureLightbox.tsx';
import { PrivacyVideoPlayer } from '../components/PrivacyVideoPlayer.tsx';
import { ReadingStatusBadge } from '../components/ReadingStatusBadge.tsx';
import { RichTextRenderer } from '../components/RichTextRenderer.tsx';
import { StoryDeeperNote, StorySimulation } from '../components/StoryExtras.tsx';
import { formatLabelVi } from '../components/storyLabels.ts';
import { StoryCard } from '../components/StoryCard.tsx';
import './story-reader.css';

async function readLocalStoryData(storyId: string) {
  const userPrefs = await getUserPreferences();
  const [progRow, bmRow, packRow, storyNotes] = await Promise.all([
    kvDb.progress.get(storyId),
    kvDb.bookmarks.get(storyId),
    kvDb.offlinePacks.get(`story:${storyId}`),
    kvDb.notes.where('lessonId').equals(storyId).toArray(),
  ]);
  return { userPrefs, progRow, bmRow, packRow, storyNotes };
}

export function StoryReaderPage() {
  const { slugOrId } = useParams<{ slugOrId: string }>();
  // A chapter change must flush the old article before the new reader starts tracking.
  return slugOrId ? <StoryReader key={slugOrId} slugOrId={slugOrId} /> : null;
}

function StoryReader({ slugOrId }: { slugOrId: string }) {
  const [searchParams] = useSearchParams();
  const resumeRequested = searchParams.get('resume') === '1';
  const requestedAnthologySlug = searchParams.get('anthology');

  const [story, setStory] = useState<StoryV2 | null>(null);
  const [category, setCategory] = useState<CategoryV2 | null>(null);
  const [categoriesById, setCategoriesById] = useState<Map<string, CategoryV2>>(new Map());
  const [allStories, setAllStories] = useState<StoryV2Summary[]>([]);
  const [anthologies, setAnthologies] = useState<AnthologyV2[]>([]);
  const [assetsById, setAssetsById] = useState<Map<string, AssetRecord>>(new Map());
  const [videosById, setVideosById] = useState<Map<string, VideoRecord>>(new Map());
  const [progress, setProgress] = useState<LessonProgress | undefined>(undefined);
  const [notes, setNotes] = useState<UserNote[]>([]);
  const [prefs, setPrefs] = useState<UserPreferences>(DEFAULT_PREFERENCES);

  const [bookmarked, setBookmarked] = useState(false);
  const [offlineSaved, setOfflineSaved] = useState(false);
  const [offlineBusy, setOfflineBusy] = useState(false);
  const [offlineFailed, setOfflineFailed] = useState(false);
  const [resumePosition, setResumePosition] = useState(0);
  const [progressFailed, setProgressFailed] = useState(false);
  const [storageAvailable, setStorageAvailable] = useState(true);
  const [panel, setPanel] = useState<'aa' | 'toc' | null>(null);
  const [retry, setRetry] = useState(0);
  const [zenMode, setZenMode] = useState(false);
  const [scrollPct, setScrollPct] = useState(0);

  const [selectedSnippet, setSelectedSnippet] = useState('');
  const [pendingHighlightQuote, setPendingHighlightQuote] = useState('');
  const [noteInput, setNoteInput] = useState('');
  const [editingNoteId, setEditingNoteId] = useState<string | null>(null);
  const [editingNoteText, setEditingNoteText] = useState('');

  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const articleRef = useRef<HTMLElement>(null);
  const toolbarRef = useRef<HTMLDivElement>(null);
  const restoring = useRef<{ ratio: number; height: number } | null>(null);
  const jumpToPosition = useCallback((ratio: number) => {
    const height = document.documentElement.scrollHeight - window.innerHeight;
    restoring.current = ratio > 0 ? { ratio, height } : null;
    window.scrollTo({ top: height * ratio, behavior: 'instant' });
  }, []);

  const maxScrollRef = useRef(0);
  const pendingSave = useRef<number | undefined>(undefined);

  const cancelPendingSave = () => {
    window.clearTimeout(pendingSave.current);
    pendingSave.current = undefined;
  };

  useEffect(() => {
    if (!panel) return;
    const closeOutside = (event: Event) => {
      if (!toolbarRef.current?.contains(event.target as Node)) setPanel(null);
    };
    const onEscape = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      toolbarRef.current?.querySelector<HTMLButtonElement>('button[aria-expanded="true"]')?.focus();
      setPanel(null);
    };
    document.addEventListener('pointerdown', closeOutside);
    document.addEventListener('focusin', closeOutside);
    document.addEventListener('keydown', onEscape);
    return () => {
      document.removeEventListener('pointerdown', closeOutside);
      document.removeEventListener('focusin', closeOutside);
      document.removeEventListener('keydown', onEscape);
    };
  }, [panel]);

  useEffect(() => {
    return () => {
      document.documentElement.removeAttribute('data-zen-mode');
    };
  }, []);

  useEffect(() => {
    let active = true;
    const load = async () => {
      setLoading(true);
      setErrorMsg(null);
      setSelectedSnippet('');
      setPendingHighlightQuote('');
      maxScrollRef.current = 0;

      try {
        const [loaded, v2Idx, registries] = await Promise.all([
          contentClient.getV2StoryBySlugOrId(slugOrId),
          contentClient.getV2Index(),
          contentClient.getRegistries(),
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
        setVideosById(new Map(registries.videos.map((v) => [v.videoId, v])));

        // A storage restriction must not turn a readable article into a load error.
        const local = await readLocalStoryData(st.id).catch(() => null);
        if (!active) return;
        if (!local) {
          setStorageAvailable(false);
          return;
        }
        const { userPrefs, progRow, bmRow, packRow, storyNotes } = local;
        setPrefs(userPrefs);
        setProgress(progRow);
        setBookmarked(Boolean(bmRow));
        const hasCopies = await isOfflinePackAvailable(packRow);
        if (!active) return;
        setOfflineSaved(hasCopies);
        setNotes(storyNotes.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)));

        const openedProg = await saveReadingProgress({
          contentId: st.id,
          contentType: 'story',
          layer: 'quick',
          scrollRatio: progRow?.scrollRatio ?? 0.02,
          deltaActiveSeconds: 1,
          contentRevision: st.version,
          autoMarkRead: userPrefs.autoMarkRead,
        }).catch(() => null);
        if (active && !openedProg) {
          setStorageAvailable(false);
          setProgressFailed(true);
        }
        if (active && openedProg) {
          setProgress(openedProg);
          maxScrollRef.current = openedProg.scrollRatio;
          if (resolveReadingStatus(openedProg) === 'in_progress') setResumePosition(openedProg.scrollRatio);
        }
      } catch (error) {
        if (active) setErrorMsg(isContentUnavailableOffline(error)
          ? 'Bài này chưa có trên thiết bị. Kết nối mạng để mở và lưu ngoại tuyến.'
          : 'Chưa thể mở bài viết. Hãy kiểm tra kết nối và thử lại.');

      } finally {
        if (active) setLoading(false);
      }
    };
    void load();
    return () => {
      active = false;
    };
  }, [slugOrId, retry]);

  useLayoutEffect(() => {
    if (!story || loading || errorMsg) return;
    const pathname = window.location.pathname;
    const anchor = document.getElementById(window.location.hash.slice(1));
    if (anchor) anchor.scrollIntoView({ behavior: 'instant' });
    else if (resumeRequested && resumePosition > 0 && resumePosition < 1) jumpToPosition(resumePosition);
    else jumpToPosition(0);

    let active = true;
    let lastSaved = Date.now();
    const flush = () => {
      if (pendingSave.current === undefined) return;
      cancelPendingSave();
      const now = Date.now();
      const seconds = Math.max(1, Math.round((now - lastSaved) / 1000));
      lastSaved = now;
      void saveReadingProgress({
        contentId: story.id,
        contentType: 'story',
        layer: 'quick',
        scrollRatio: maxScrollRef.current,
        deltaActiveSeconds: Math.min(seconds, 60),
        contentRevision: story.version,
        autoMarkRead: prefs.autoMarkRead,
      }).then((next) => {
        if (active) {
          setProgress(next);
          setProgressFailed(false);
        }
      }).catch(() => {
        if (active) setProgressFailed(true);
      });
    };

    const onScroll = () => {
      // A lazy route can collapse the outgoing article before navigation completes.
      if (window.location.pathname !== pathname || !articleRef.current?.offsetHeight) return;
      const distance = document.documentElement.scrollHeight - window.innerHeight;
      if (distance <= 0) return;
      const ratio = Math.min(1, Math.max(0, window.scrollY / distance));
      setScrollPct(Math.round(ratio * 100));
      if (!storageAvailable) return;
      const target = restoring.current;
      if (target && (target.height !== distance || Math.abs(target.ratio - ratio) < 0.001)) return;
      restoring.current = null;
      maxScrollRef.current = Math.max(maxScrollRef.current, ratio);
      cancelPendingSave();
      pendingSave.current = window.setTimeout(flush, 650);
    };
    const onVisibility = () => {
      if (document.hidden) flush();
      else lastSaved = Date.now();
    };

    // Fonts and simulations can settle after the first frame. Never pull the reader
    // back to a saved percentage once they have started navigating themselves.
    const release = () => { restoring.current = null; };
    const resize = new ResizeObserver(() => {
      const target = restoring.current;
      if (target && target.height !== document.documentElement.scrollHeight - window.innerHeight) {
        jumpToPosition(target.ratio);
      }
    });
    if (articleRef.current) resize.observe(articleRef.current);
    window.addEventListener('pointerdown', release);
    window.addEventListener('keydown', release);
    window.addEventListener('wheel', release, { passive: true });
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('kv:flush-progress', flush);
    window.addEventListener('pagehide', flush);
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      active = false;
      resize.disconnect();
      window.removeEventListener('pointerdown', release);
      window.removeEventListener('keydown', release);
      window.removeEventListener('wheel', release);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('kv:flush-progress', flush);
      window.removeEventListener('pagehide', flush);
      document.removeEventListener('visibilitychange', onVisibility);
      flush();
    };
  }, [story, loading, errorMsg, resumeRequested, resumePosition, prefs.autoMarkRead, jumpToPosition, storageAvailable]);

  const applyReaderPatch = useCallback(async (patch: Partial<UserPreferences>) => {
    const next = storageAvailable ? await saveUserPreferences(patch).catch(() => null) : null;
    if (next) setPrefs(next);
    else setPrefs((current) => ({ ...current, ...patch }));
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
  }, [storageAvailable]);

  const handleToggleZen = () => {
    const next = !zenMode;
    setPanel(null);
    setZenMode(next);
    if (next) document.documentElement.setAttribute('data-zen-mode', 'true');
    else document.documentElement.removeAttribute('data-zen-mode');
  };

  const handleSelectionCapture = () => {
    if (!storageAvailable) return;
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
      id: `note-${crypto.randomUUID()}`,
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
        {errorMsg && (
          <button type="button" className="btn btn-sm btn-primary" style={{ width: 'fit-content' }} onClick={() => setRetry((n) => n + 1)}>
            Thử lại
          </button>
        )}
        <Link to="/" className="btn btn-sm" style={{ width: 'fit-content' }}>
          Quay về Trang chủ
        </Link>
      </div>
    );
  }

  const heroAssetRaw = story.heroAssetId ? assetsById.get(story.heroAssetId) : undefined;
  const heroAsset = heroAssetRaw && story.heroCaptionVi ? { ...heroAssetRaw, captionVi: story.heroCaptionVi } : heroAssetRaw;
  const isRead = resolveReadingStatus(progress) === 'read';
  const canResume = progress && resolveReadingStatus(progress) === 'in_progress' && progress.scrollRatio > 0 && progress.scrollRatio < 1;
  const offlineLabel = offlineBusy ? 'Đang tải...' : offlineFailed ? 'Tải lại' : offlineSaved ? 'Đã lưu ngoại tuyến' : 'Lưu ngoại tuyến';
  const resolvedTheme = prefs.theme === 'paper' || prefs.readerSurface === 'sepia' ? 'paper' : prefs.theme === 'dark' ? 'dark' : 'light';

  return (
    <article ref={articleRef} className="reader-shell story-reader">
      <div className="reading-progress-bar" style={{ width: `${scrollPct}%` }} aria-hidden="true" />

      {/* Compact Sticky Reader Toolbar */}
      <div ref={toolbarRef} className="reader-toolbar-sticky">
        <div className="story-actions" role="group" aria-label="Công cụ trình đọc">
          <button
            type="button"
            className="btn btn-sm btn-primary"
            aria-label="Nghe"
            onClick={() => void audioEngine.playStory(story)}
          >
            <Headphones size={15} aria-hidden="true" />
            <span>Nghe</span>
          </button>
          <button
            type="button"
            className="btn btn-sm"
            aria-expanded={panel === 'aa'}
            aria-label="Cài đặt chữ và nền đọc Aa"
            onClick={() => setPanel(panel === 'aa' ? null : 'aa')}
          >
            <span>Aa</span>
          </button>

          {subheadings.length > 0 && (
            <button
              type="button"
              className="btn btn-sm"
              aria-label="Mục lục"
              title="Mục lục"
              aria-expanded={panel === 'toc'}
              onClick={() => setPanel(panel === 'toc' ? null : 'toc')}
            >
              <List size={15} aria-hidden="true" />
              <span className="action-label">Mục lục</span>
            </button>
          )}

          <button
            type="button"
            className="btn btn-sm"
            aria-label={bookmarked ? 'Đã lưu' : 'Lưu'}
            title={bookmarked ? 'Bỏ lưu bài' : 'Lưu bài'}
            aria-pressed={bookmarked}
            disabled={!storageAvailable}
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
            <span className="action-label">{bookmarked ? 'Đã lưu' : 'Lưu'}</span>
          </button>

          <button
            type="button"
            className="btn btn-sm"
            disabled={!storageAvailable || offlineBusy}
            aria-label={offlineLabel}
            title={offlineLabel}
            onClick={async () => {
              setOfflineBusy(true);
              setOfflineFailed(false);
              try {
                await downloadV2StoryOffline(story);
                setOfflineSaved(true);
              } catch {
                setOfflineFailed(true);
              } finally {
                setOfflineBusy(false);
              }
            }}
          >
            {offlineSaved ? <Check size={15} aria-hidden="true" /> : <Download size={15} aria-hidden="true" />}
            <span className="action-label">{offlineLabel}</span>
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
        {offlineFailed && <p role="status" className="story-actions-status">Chưa lưu đủ tệp để đọc ngoại tuyến. Hãy kiểm tra kết nối và tải lại.</p>}
        {progressFailed && <p role="status" className="story-actions-status">Chưa lưu được vị trí đọc trên thiết bị này.</p>}

        {/* Aa Typography & Theme Popover */}
        {panel === 'aa' && (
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
        {panel === 'toc' && subheadings.length > 0 && (
          <nav className="surface-panel" aria-label="Mục lục câu chuyện">
            <strong style={{ display: 'block', marginBottom: '0.5rem', fontSize: '0.92rem' }}>Trong câu chuyện này</strong>
            <ul style={{ margin: 0, paddingLeft: '1.25rem', display: 'grid', gap: '0.35rem' }}>
              {subheadings.map((sh) => (
                <li key={sh.id}>
                  <a href={`#${sh.id}`} onClick={() => setPanel(null)}>{sh.text}</a>
                </li>
              ))}
            </ul>
          </nav>
        )}
      </div>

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
          {canResume ? (
            <button type="button" className="btn btn-sm" onClick={() => jumpToPosition(progress.scrollRatio)}>
              Đọc tiếp từ {Math.round(progress.scrollRatio * 100)}%
              <ArrowRight size={14} aria-hidden="true" />
            </button>
          ) : <ReadingStatusBadge progress={progress} currentRevision={story.version} compact />}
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
      {heroAsset && <FigureLightbox asset={heroAsset} responsive />}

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
            return <StoryDeeperNote key={block.id} block={block} highlights={highlightTerms} />;
          }
          if (block.type === 'simulation') {
            return <StorySimulation key={block.id} block={block} />;
          }
          if (block.type === 'video') {
            const vid = videosById.get(block.videoId);
            if (!vid) return null;
            return (
              <section key={block.id} aria-label={`Video: ${vid.titleVi}`}>
                <PrivacyVideoPlayer
                  video={vid}
                  compact
                  editorialNote={block.captionVi}
                  highlightMoments={block.highlightMoments}
                />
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
        style={{ display: storageAvailable ? 'flex' : 'none', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: '0.75rem' }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
          <ReadingStatusBadge progress={progress} currentRevision={story.version} />
        </div>
        <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
          {!isRead ? (
            <button
              type="button"
              className="btn btn-sm btn-primary"
              onClick={() => {
                cancelPendingSave();
                maxScrollRef.current = 1;
                void markReadManual({
                  contentId: story.id,
                  contentType: 'story',
                  layer: 'quick',
                  contentRevision: story.version,
                }).then(setProgress);
              }}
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
                onClick={() => {
                  cancelPendingSave();
                  maxScrollRef.current = 0;
                  void markUnreadManual({ contentId: story.id, contentType: 'story' }).then(setProgress);
                }}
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
      <section id="story-note-composer" className="surface-panel" style={{ display: storageAvailable ? 'grid' : 'none', gap: '0.85rem' }}>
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
        <nav className="surface-panel" aria-label="Điều hướng chương tuyển tập" style={{ display: 'grid', gap: '0.75rem' }}>
          {activeAnthology.chapterTransitions?.[story.id] && (
            <div className="chapter-transition-box">
              {activeAnthology.chapterTransitions[story.id]}
            </div>
          )}
          <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.75rem' }}>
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
          </div>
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
