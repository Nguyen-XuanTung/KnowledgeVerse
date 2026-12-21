import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { CheckCircle2, Highlighter, RotateCcw } from 'lucide-react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { planNextReading } from '../../domain/reading/nextReading.ts';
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
import { PageError, PageLoading } from '../components/PageState.tsx';
import { ReadingStatusBadge } from '../components/ReadingStatusBadge.tsx';
import { ReaderTools } from '../components/reader/ReaderTools.tsx';
import { StoryAssumptions } from '../components/reader/StoryAssumptions.tsx';
import { StoryBody } from '../components/reader/StoryBody.tsx';
import { StoryContents } from '../components/reader/StoryContents.tsx';
import { StoryCover } from '../components/reader/StoryCover.tsx';
import { StoryNext } from '../components/reader/StoryNext.tsx';
import { StoryNotes } from '../components/reader/StoryNotes.tsx';
import { StorySources } from '../components/reader/StorySources.tsx';
import { useHideNavOnScroll } from '../utils/useHideNavOnScroll.ts';
import { usePageTitle } from '../utils/usePageTitle.ts';
import './story-reader.css';

async function readLocalStoryData(storyId: string) {
  const userPrefs = await getUserPreferences();
  const [progressRows, bmRow, packRow, storyNotes] = await Promise.all([
    kvDb.progress.toArray(),
    kvDb.bookmarks.get(storyId),
    kvDb.offlinePacks.get(`story:${storyId}`),
    kvDb.notes.where('lessonId').equals(storyId).toArray(),
  ]);
  return {
    userPrefs,
    progRow: progressRows.find((row) => row.lessonId === storyId),
    readIds: new Set(progressRows.filter((row) => resolveReadingStatus(row) === 'read').map((row) => row.lessonId)),
    bmRow,
    packRow,
    storyNotes,
  };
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
  const [readIds, setReadIds] = useState<ReadonlySet<string>>(new Set());
  const [notes, setNotes] = useState<UserNote[]>([]);
  const [prefs, setPrefs] = useState<UserPreferences>(DEFAULT_PREFERENCES);

  const [bookmarked, setBookmarked] = useState(false);
  const [offline, setOffline] = useState<'none' | 'saving' | 'saved' | 'failed'>('none');
  const [resumePosition, setResumePosition] = useState(0);
  const [progressFailed, setProgressFailed] = useState(false);
  const [storageAvailable, setStorageAvailable] = useState(true);
  const [retry, setRetry] = useState(0);
  const [zenMode, setZenMode] = useState(false);

  const [selectedSnippet, setSelectedSnippet] = useState('');
  const [pendingHighlightQuote, setPendingHighlightQuote] = useState('');

  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const articleRef = useRef<HTMLElement>(null);
  const progressBarRef = useRef<HTMLDivElement>(null);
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

  usePageTitle(story?.title);
  useHideNavOnScroll();

  useEffect(() => {
    if (!zenMode) return;
    document.documentElement.setAttribute('data-zen-mode', 'true');
    // An open panel or picture handles Escape first and keeps the reader where they are.
    const onEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !document.querySelector('dialog[open], .reader-panel')) setZenMode(false);
    };
    document.addEventListener('keydown', onEscape, true);
    return () => {
      document.removeEventListener('keydown', onEscape, true);
      document.documentElement.removeAttribute('data-zen-mode');
    };
  }, [zenMode]);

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
        const { userPrefs, progRow, readIds: finished, bmRow, packRow, storyNotes } = local;
        setPrefs(userPrefs);
        setProgress(progRow);
        setReadIds(finished);
        setBookmarked(Boolean(bmRow));
        const hasCopies = await isOfflinePackAvailable(packRow);
        if (!active) return;
        setOffline(hasCopies ? 'saved' : 'none');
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
      if (progressBarRef.current) progressBarRef.current.style.transform = `scaleX(${ratio})`;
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

  const handleSelectionCapture = () => {
    if (!storageAvailable) return;
    const sel = window.getSelection();
    const raw = sel?.toString().replace(/\s+/g, ' ').trim() ?? '';
    setSelectedSnippet(raw.length >= 6 && raw.length <= 500 ? raw : '');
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
    window.getSelection()?.removeAllRanges();
  };

  const handleDeleteNote = async (noteId: string) => {
    await kvDb.notes.delete(noteId);
    setNotes((prev) => prev.filter((n) => n.id !== noteId));
  };

  const handleEditNote = async (note: UserNote, noteText: string) => {
    const updated: UserNote = { ...note, noteText, updatedAt: new Date().toISOString() };
    await kvDb.notes.put(updated);
    setNotes((prev) => prev.map((n) => (n.id === note.id ? updated : n)));
  };

  const handleToggleBookmark = async () => {
    if (!story) return;
    if (bookmarked) await kvDb.bookmarks.delete(story.id);
    else await kvDb.bookmarks.put({ id: story.id, kind: 'story', updatedAt: new Date().toISOString() });
    setBookmarked(!bookmarked);
  };

  const handleSaveOffline = async () => {
    if (!story) return;
    setOffline('saving');
    setOffline(await downloadV2StoryOffline(story).then(() => 'saved' as const, () => 'failed' as const));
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

  const readingAnthology = Boolean(requestedAnthologySlug && activeAnthology);
  const next = useMemo(
    () => story && planNextReading({ story, stories: allStories, readStoryIds: readIds, anthology: activeAnthology, readingAnthology }),
    [story, allStories, readIds, activeAnthology, readingAnthology],
  );

  const heroAsset = useMemo(() => {
    const asset = story?.heroAssetId ? assetsById.get(story.heroAssetId) : undefined;
    return asset && story?.heroCaptionVi ? { ...asset, captionVi: story.heroCaptionVi } : asset;
  }, [story, assetsById]);

  if (loading) return <PageLoading label="Đang mở câu chuyện..." />;

  if (errorMsg) return <PageError message={errorMsg} onRetry={() => setRetry((n) => n + 1)} />;

  if (!story || !next) {
    return (
      <div className="page-state">
        <h1 className="page-title">Không tìm thấy câu chuyện</h1>
        <p>Đường dẫn này có thể đã gõ nhầm.</p>
        <Link to="/explore" className="btn">Xem các chuyên mục</Link>
      </div>
    );
  }

  const status = resolveReadingStatus(progress);
  const resumeAt = progress && status === 'in_progress' && progress.scrollRatio > 0 && progress.scrollRatio < 1 ? progress.scrollRatio : undefined;

  return (
    <article ref={articleRef} className="story-reader" data-tone={story.categoryId} data-format={story.format}>
      <div ref={progressBarRef} className="reading-progress-bar" aria-hidden="true" />

      <StoryCover
        story={story}
        category={category}
        anthology={activeAnthology}
        chapterNumber={next.chapterNumber}
        readingAnthology={readingAnthology}
        heroAsset={heroAsset}
        progress={progress}
        resumeAt={resumeAt}
        onResume={() => resumeAt && jumpToPosition(resumeAt)}
      />

      <div className="story-spread">
        <ReaderTools
          headings={subheadings}
          prefs={prefs}
          storageAvailable={storageAvailable}
          progressFailed={progressFailed}
          bookmarked={bookmarked}
          offline={offline}
          zenMode={zenMode}
          onListen={() => void audioEngine.playStory(story)}
          onPatchPrefs={(patch) => void applyReaderPatch(patch)}
          onToggleBookmark={() => void handleToggleBookmark()}
          onSaveOffline={() => void handleSaveOffline()}
          onToggleZen={() => setZenMode((on) => !on)}
        />
        {subheadings.length > 1 && <StoryContents className="story-toc" headings={subheadings} />}

        <div className="story-column">
          {story.whatIfAssumptions && <StoryAssumptions assumptions={story.whatIfAssumptions} />}

          <div
            className="reader-prose"
            onMouseUp={handleSelectionCapture}
            onKeyUp={handleSelectionCapture}
            onTouchEnd={handleSelectionCapture}
          >
            <StoryBody blocks={story.blocks} assetsById={assetsById} videosById={videosById} highlights={highlightTerms} />
          </div>

          {story.epistemicNote && (
            <aside className="story-limits" aria-label="Lưu ý giới hạn bằng chứng">
              <strong>Giới hạn bằng chứng và diễn giải</strong>
              <p>{story.epistemicNote}</p>
            </aside>
          )}

          <div className="story-finish" hidden={!storageAvailable}>
            <ReadingStatusBadge progress={progress} currentRevision={story.version} />
            {status !== 'read' ? (
              <button
                type="button"
                className="btn"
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
                <CheckCircle2 size={16} aria-hidden="true" />
                Đánh dấu đã đọc
              </button>
            ) : (
              <>
                <button type="button" className="btn btn-sm" onClick={() => void toggleContentReadAgain(story.id).then(setProgress)}>
                  <RotateCcw size={15} aria-hidden="true" />
                  {progress?.readAgain ? 'Bỏ đánh dấu đọc lại' : 'Muốn đọc lại'}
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

          <StorySources sources={story.sources} review={story.review} />
          <StoryNotes
            notes={notes}
            quote={pendingHighlightQuote}
            hidden={!storageAvailable}
            onDropQuote={() => setPendingHighlightQuote('')}
            onAdd={saveNoteOrHighlight}
            onEdit={handleEditNote}
            onDelete={handleDeleteNote}
          />
        </div>
      </div>

      <StoryNext
        plan={next}
        category={category}
        categoriesById={categoriesById}
        anthology={activeAnthology}
        transition={activeAnthology?.chapterTransitions?.[story.id]}
      />

      {selectedSnippet && (
        <div className="selection-popover-bar" role="region" aria-label="Tác vụ đoạn văn vừa chọn">
          <span>{selectedSnippet}</span>
          <div className="chip-row">
            <button type="button" className="btn btn-sm btn-primary" onClick={() => void saveNoteOrHighlight(selectedSnippet, 'Đoạn tô sáng')}>
              <Highlighter size={15} aria-hidden="true" />
              Tô sáng
            </button>
            <button
              type="button"
              className="btn btn-sm"
              onClick={() => {
                setPendingHighlightQuote(selectedSnippet);
                setSelectedSnippet('');
                document.getElementById('story-note-composer')?.scrollIntoView();
              }}
            >
              Lưu kèm ghi chú
            </button>
            <button type="button" className="btn btn-sm btn-ghost" onClick={() => setSelectedSnippet('')}>Đóng</button>
          </div>
        </div>
      )}
    </article>
  );
}
