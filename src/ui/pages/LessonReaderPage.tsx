import {
  ArrowLeft,
  Bookmark,
  Check,
  CheckCircle2,
  Copy,
  Download,
  Flag,
  Heart,
  Maximize2,
  Minimize2,
  RotateCcw,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { resolveReadingStatus, type ReadingLayer } from '../../domain/reading/readingStateEngine.ts';
import type { LessonSummary } from '../../domain/recommendation/discoveryEngine.ts';
import type {
  AssetRecord,
  ClaimRecord,
  Lesson,
  LessonProgress,
  QuizQuestion,
  SourceRecord,
  VideoRecord,
} from '../../domain/schemas/index.ts';
import { contentClient, isContentUnavailableOffline } from '../../infrastructure/contentClient.ts';
import { kvDb, saveUserPreferences } from '../../infrastructure/db.ts';
import { downloadOfflinePack, isOfflinePackAvailable } from '../../infrastructure/offlineManager.ts';
import {
  markReadManual,
  markUnreadManual,
  saveReadingProgress,
  toggleContentFavorite,
  toggleContentReadAgain,
} from '../../infrastructure/readingStateStore.ts';
import { getSimulationSpec } from '../../simulations/catalog.ts';
import { EPISTEMIC_LABELS_VI, labelVi, VERIFICATION_STATUS_VI } from '../utils/labelsVi.ts';
import { FigureLightbox } from '../components/FigureLightbox.tsx';
import { FormulaBlock } from '../components/FormulaBlock.tsx';
import { PrivacyVideoPlayer } from '../components/PrivacyVideoPlayer.tsx';
import { QuizWidget } from '../components/QuizWidget.tsx';
import { ReadingStatusBadge } from '../components/ReadingStatusBadge.tsx';
import { SimulationStage } from '../components/SimulationStage.tsx';

type ReadingMode = ReadingLayer;
type DeepenKey =
  | 'simpler'
  | 'everyday'
  | 'visuals'
  | 'videos'
  | 'formula'
  | 'prereq'
  | 'simulation'
  | 'evidence'
  | 'further';

function renderParagraphs(text: string) {
  const parts = text
    .split(/\n{2,}/)
    .map((p) => p.trim())
    .filter(Boolean);
  if (parts.length <= 1) return <p>{text}</p>;
  return (
    <>
      {parts.map((para, idx) => (
        <p key={idx}>{para}</p>
      ))}
    </>
  );
}

export function LessonReaderPage() {
  const { lessonId = '' } = useParams();
  const [lesson, setLesson] = useState<Lesson | null>(null);
  const [quizzes, setQuizzes] = useState<QuizQuestion[]>([]);
  const [assets, setAssets] = useState<AssetRecord[]>([]);
  const [videos, setVideos] = useState<VideoRecord[]>([]);
  const [sources, setSources] = useState<SourceRecord[]>([]);
  const [claims, setClaims] = useState<ClaimRecord[]>([]);
  const [relatedSummaries, setRelatedSummaries] = useState<LessonSummary[]>([]);
  const [mode, setMode] = useState<ReadingMode>('explore');
  const [activeDeepen, setActiveDeepen] = useState<DeepenKey | null>(null);
  const [fontSize, setFontSize] = useState<'sm' | 'md' | 'lg' | 'xl'>('md');
  const [surface, setSurface] = useState<'default' | 'sepia'>('default');
  const [autoMarkRead, setAutoMarkRead] = useState(false);
  const [progress, setProgress] = useState<LessonProgress | undefined>(undefined);
  const [zenMode, setZenMode] = useState(false);
  const [scrollPct, setScrollPct] = useState(0);
  const [bookmarked, setBookmarked] = useState(false);
  const [noteInput, setNoteInput] = useState('');
  const [notes, setNotes] = useState<Array<{ id: string; noteText: string; updatedAt: string }>>([]);
  const [copiedPrompt, setCopiedPrompt] = useState(false);
  const [offlineSaved, setOfflineSaved] = useState(false);
  const [offlineBusy, setOfflineBusy] = useState(false);
  const [offlineError, setOfflineError] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [loadAttempt, setLoadAttempt] = useState(0);
  const [reportOpen, setReportOpen] = useState(false);
  const [reportText, setReportText] = useState('');
  const [reportStatus, setReportStatus] = useState('');
  const [loading, setLoading] = useState(true);
  const activeSecRef = useRef(0);
  const restoringScrollRef = useRef(false);

  useEffect(() => {
    document.documentElement.setAttribute('data-zen-mode', zenMode ? 'true' : 'false');
    return () => {
      document.documentElement.removeAttribute('data-zen-mode');
    };
  }, [zenMode]);

  useEffect(() => {
    let mounted = true;
    setLoading(true);
    setLoadError(null);
    setOfflineSaved(false);
    setActiveDeepen(null);

    Promise.all([
      contentClient.getLessonById(lessonId),
      contentClient.getRegistries(),
      contentClient.getLessonIndex(),
      kvDb.preferences.get('user'),
      kvDb.bookmarks.get(lessonId),
      kvDb.notes.where('lessonId').equals(lessonId).toArray(),
      kvDb.progress.get(lessonId),
    ])
      .then(([res, reg, idx, pref, bm, savedNotes, savedProg]) => {
        if (!mounted) return;
        if (!res) {
          setLesson(null);
          setLoading(false);
          return;
        }
        setLesson(res.lesson);
        setQuizzes(res.quizzes);
        setAssets(reg.assets);
        setVideos(reg.videos);
        setSources(reg.sources);
        setClaims(res.claims.length > 0 ? res.claims : reg.claims.filter((c) => c.lessonId === res.lesson.id));
        setRelatedSummaries(
          idx.filter(
            (item) =>
              res.lesson.relatedLessonIds.includes(item.id) ||
              res.lesson.prerequisiteLessonIds.includes(item.id),
          ),
        );
        if (pref?.fontSize) {
          setFontSize(pref.fontSize);
          document.documentElement.setAttribute('data-font-size', pref.fontSize);
        }
        if (pref) {
          const surf = pref.readerSurface ?? 'default';
          setSurface(surf);
          document.documentElement.setAttribute('data-reader-surface', surf);
          if (typeof pref.zenMode === 'boolean') {
            setZenMode(pref.zenMode);
          }
          setAutoMarkRead(Boolean(pref.autoMarkRead));
        }
        setProgress(savedProg);
        setBookmarked(Boolean(bm));
        setNotes(savedNotes);
        void kvDb.offlinePacks.get(`lesson:${res.lesson.id}`).then(isOfflinePackAvailable).then((available) => {
          if (mounted) setOfflineSaved(available);
        }).catch(() => {});
        if (savedProg?.lastLayer) setMode(savedProg.lastLayer);
        setLoading(false);

        if (savedProg && savedProg.scrollRatio > 0.05) {
          restoringScrollRef.current = true;
          setTimeout(() => {
            const docH = document.documentElement.scrollHeight - window.innerHeight;
            if (docH > 100) window.scrollTo({ top: docH * savedProg.scrollRatio });
            setTimeout(() => {
              restoringScrollRef.current = false;
            }, 150);
          }, 120);
        }
      })
      .catch((error: unknown) => {
        if (!mounted) return;
        setLesson(null);
        setLoadError(isContentUnavailableOffline(error)
          ? 'Bài này chưa có trên thiết bị. Kết nối mạng để mở và lưu ngoại tuyến.'
          : 'Chưa mở được bài học. Kiểm tra kết nối và thử lại.');
        setLoading(false);
      });

    return () => {
      mounted = false;
    };
  }, [lessonId, loadAttempt]);

  // Track scroll progress & active foreground time cleanly
  useEffect(() => {
    if (!lesson) return;
    let timer: ReturnType<typeof setTimeout> | null = null;
    const computeRatio = () => {
      const docH = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      return Math.min(1, Math.max(0, window.scrollY / docH));
    };
    const tickInterval = setInterval(() => {
      if (document.visibilityState === 'visible') activeSecRef.current += 1;
    }, 1000);
    const flushNow = () => {
      if (timer) {
        clearTimeout(timer);
        timer = null;
      }
      const deltaActiveSeconds = activeSecRef.current;
      activeSecRef.current = 0;
      void saveReadingProgress({
        contentId: lesson.id,
        contentType: lesson.isDeepDive ? 'deep_dive' : 'lesson',
        layer: mode,
        scrollRatio: computeRatio(),
        deltaActiveSeconds,
        autoMarkRead,
      }).then(setProgress);
    };
    const onScroll = () => {
      if (restoringScrollRef.current) return;
      const ratio = computeRatio();
      setScrollPct(Math.round(ratio * 100));
      if (timer) clearTimeout(timer);
      timer = setTimeout(flushNow, 400);
    };
    const onVisibilityChange = () => {
      if (document.visibilityState === 'hidden') {
        flushNow();
      }
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('kv:flush-progress', flushNow);
    document.addEventListener('visibilitychange', onVisibilityChange);
    return () => {
      clearInterval(tickInterval);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('kv:flush-progress', flushNow);
      document.removeEventListener('visibilitychange', onVisibilityChange);
      if (timer) clearTimeout(timer);
    };
  }, [lesson, mode, autoMarkRead]);

  const lessonAssets = useMemo(() => {
    if (!lesson) return [];
    const ids = new Set([lesson.heroAssetId, ...lesson.visualAssetIds]);
    return assets.filter((a) => ids.has(a.assetId));
  }, [lesson, assets]);

  const lessonVideos = useMemo(() => {
    if (!lesson) return [];
    return videos.filter((v) => lesson.videoIds.includes(v.videoId));
  }, [lesson, videos]);

  const lessonSources = useMemo(() => {
    if (!lesson) return [];
    return sources.filter((s) => lesson.sourceIds.includes(s.sourceId));
  }, [lesson, sources]);

  const simSpec = lesson?.simulationId ? getSimulationSpec(lesson.simulationId) : undefined;

  const handleFontSize = async (size: 'sm' | 'md' | 'lg' | 'xl') => {
    setFontSize(size);
    document.documentElement.setAttribute('data-font-size', size);
    await saveUserPreferences({ fontSize: size });
  };

  const handleModeChange = (nextMode: ReadingMode) => {
    setMode(nextMode);
    if (!lesson) return;
    const docH = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    const ratio = Math.min(1, Math.max(0, window.scrollY / docH));
    void saveReadingProgress({
      contentId: lesson.id,
      contentType: lesson.isDeepDive ? 'deep_dive' : 'lesson',
      layer: nextMode,
      scrollRatio: ratio,
      autoMarkRead,
    }).then(setProgress);
  };

  const readingStatus = resolveReadingStatus(progress);

  const handleToggleRead = async () => {
    if (!lesson) return;
    const next =
      readingStatus === 'read'
        ? await markUnreadManual({ contentId: lesson.id, contentType: lesson.isDeepDive ? 'deep_dive' : 'lesson' })
        : await markReadManual({
            contentId: lesson.id,
            contentType: lesson.isDeepDive ? 'deep_dive' : 'lesson',
            layer: mode,
          });
    setProgress(next);
  };

  const handleBookmark = async () => {
    if (!lesson) return;
    if (bookmarked) {
      await kvDb.bookmarks.delete(lesson.id);
      setBookmarked(false);
    } else {
      await kvDb.bookmarks.put({ id: lesson.id, kind: 'lesson', updatedAt: new Date().toISOString() });
      setBookmarked(true);
    }
  };

  const handleSaveNote = async () => {
    if (!lesson || !noteInput.trim()) return;
    const now = new Date().toISOString();
    const entry = {
      id: `${lesson.id}-${crypto.randomUUID()}`,
      lessonId: lesson.id,
      noteText: noteInput.trim(),
      createdAt: now,
      updatedAt: now,
    };
    await kvDb.notes.put(entry);
    setNotes((prev) => [entry, ...prev]);
    setNoteInput('');
  };

  const handleDownloadOffline = async () => {
    if (!lesson || offlineBusy) return;
    setOfflineBusy(true);
    setOfflineError(false);
    try {
      await downloadOfflinePack({
        packId: `lesson:${lesson.id}`,
        title: lesson.title,
        kind: 'lesson',
        domainIds: [lesson.domainId],
        assetIds: [lesson.heroAssetId, ...lesson.visualAssetIds, ...quizzes.flatMap((quiz) => quiz.assetId ? [quiz.assetId] : [])],
      });
      setOfflineSaved(true);
    } catch {
      setOfflineError(true);
    } finally {
      setOfflineBusy(false);
    }
  };

  const handleCopyGeminiPrompt = async () => {
    if (!lesson) return;
    const prompt = `Hãy giúp tôi đào sâu chủ đề "${lesson.title}". Ngữ cảnh tóm tắt: ${lesson.quickSummary} Các nguồn tham khảo nền tảng: ${lessonSources.map((s) => `${s.organization} (${s.url})`).join(', ')}. Hãy phân biệt rõ phần kiến thức đã xác lập với giả thuyết còn tranh luận và giải thích bằng ví dụ trực quan.`;
    await navigator.clipboard.writeText(prompt);
    setCopiedPrompt(true);
    setTimeout(() => setCopiedPrompt(false), 2500);
  };

  const handleSubmitReport = async () => {
    if (!lesson || reportText.trim().length < 10) return;
    const resp = await fetch('/api/v1/reports', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        targetType: 'lesson',
        targetId: lesson.id,
        category: 'factual_error',
        description: reportText.trim(),
      }),
    });
    if (resp.ok) {
      setReportStatus('Đã ghi nhận phản hồi học liệu. Cảm ơn bạn đã đóng góp.');
      setReportText('');
    } else {
      setReportStatus('Không thể gửi lúc này, vui lòng thử lại sau.');
    }
  };

  if (loading) return <div className="surface-panel">Đang tải bài học...</div>;
  if (!lesson) {
    return (
      <div className="surface-panel">
        <p>{loadError ?? 'Không tìm thấy bài học này.'}</p>
        {loadError && <button type="button" className="btn" onClick={() => setLoadAttempt((attempt) => attempt + 1)}>Thử lại</button>}
        <Link to="/explore" className="btn btn-primary">Về trang Khám phá</Link>
      </div>
    );
  }

  return (
    <article className="reader-shell" style={zenMode ? { maxWidth: '76ch' } : undefined}>
      <div className="reading-progress-bar" style={{ width: `${scrollPct}%` }} aria-hidden="true" />

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap', marginBottom: '1rem' }}>
        <Link to={`/domain/${lesson.domainId}`} className="btn btn-sm btn-ghost">
          <ArrowLeft size={15} aria-hidden="true" />
          <span>Về lĩnh vực</span>
        </Link>

        <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap', alignItems: 'center' }}>
          <div role="group" aria-label="Cỡ chữ đọc bài" className="chip-row">
            {(['sm', 'md', 'lg', 'xl'] as const).map((sz) => (
              <button
                key={sz}
                type="button"
                className="chip"
                aria-pressed={fontSize === sz}
                onClick={() => void handleFontSize(sz)}
              >
                {sz.toUpperCase()}
              </button>
            ))}
          </div>
          <button
            type="button"
            className="btn btn-sm"
            onClick={() => {
              const nextZen = !zenMode;
              setZenMode(nextZen);
              void saveUserPreferences({ zenMode: nextZen });
            }}
          >
            {zenMode ? <Minimize2 size={15} aria-hidden="true" /> : <Maximize2 size={15} aria-hidden="true" />}
            <span>{zenMode ? 'Thu gọn' : 'Toàn màn hình'}</span>
          </button>
          <button
            type="button"
            className="btn btn-sm"
            onClick={async () => {
              const nextSurf = surface === 'sepia' ? 'default' : 'sepia';
              setSurface(nextSurf);
              document.documentElement.setAttribute('data-reader-surface', nextSurf);
              await saveUserPreferences({ readerSurface: nextSurf });
            }}
          >
            <span>{surface === 'sepia' ? 'Nền chuẩn' : 'Dịu mắt'}</span>
          </button>
          <button type="button" className="btn btn-sm" onClick={() => void handleBookmark()}>
            <Bookmark size={15} aria-hidden="true" />
            <span>{bookmarked ? 'Đã lưu' : 'Lưu'}</span>
          </button>
          <button type="button" className="btn btn-sm" disabled={offlineBusy} onClick={() => void handleDownloadOffline()}>
            {offlineSaved ? <Check size={15} aria-hidden="true" /> : <Download size={15} aria-hidden="true" />}
            <span>{offlineSaved ? 'Đã lưu ngoại tuyến' : offlineBusy ? 'Đang tải…' : 'Lưu ngoại tuyến'}</span>

          </button>
        </div>
      </div>
      {offlineError && <p role="status">Chưa lưu đủ nội dung để đọc ngoại tuyến. Thử lại nhé.</p>}

      <header className="page-header">
        <div className="chip-row" style={{ marginBottom: '0.6rem' }}>
          <ReadingStatusBadge progress={progress} />
          <span className="badge badge-info">{labelVi(EPISTEMIC_LABELS_VI, lesson.epistemicStatus)}</span>
          <span className="badge">{labelVi(VERIFICATION_STATUS_VI, lesson.verificationStatus)}</span>
          <span className="badge">Đọc nhanh {lesson.readingMinutesQuick}p · Khám phá {lesson.readingMinutesExplore}p · Chuyên sâu {lesson.readingMinutesDeep}p</span>
        </div>
        <h1 className="page-title">{lesson.title}</h1>
        <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', marginTop: '0.75rem' }}>
          <button
            type="button"
            className={readingStatus === 'read' ? 'btn btn-sm' : 'btn btn-sm btn-primary'}
            onClick={() => void handleToggleRead()}
          >
            <CheckCircle2 size={15} aria-hidden="true" />
            <span>{readingStatus === 'read' ? 'Bỏ đánh dấu đã đọc' : 'Đánh dấu đã đọc'}</span>
          </button>
          <button
            type="button"
            className="btn btn-sm"
            aria-pressed={Boolean(progress?.readAgain)}
            onClick={async () => setProgress(await toggleContentReadAgain(lesson.id))}
          >
            <RotateCcw size={14} aria-hidden="true" />
            <span>{progress?.readAgain ? 'Đã đánh dấu đọc lại' : 'Muốn đọc lại'}</span>
          </button>
          <button
            type="button"
            className="btn btn-sm"
            aria-pressed={Boolean(progress?.favorite)}
            onClick={async () => setProgress(await toggleContentFavorite(lesson.id))}
          >
            <Heart size={14} aria-hidden="true" />
            <span>{progress?.favorite ? 'Đã thích' : 'Yêu thích'}</span>
          </button>
        </div>
        {lesson.cautionNotice && (
          <div className="notice-box notice-warning" style={{ marginTop: '0.75rem' }}>
            {lesson.cautionNotice}
          </div>
        )}
      </header>

      {/* 3 Reading Modes */}
      <div className="chip-row" role="tablist" aria-label="Chế độ độ sâu bài đọc" style={{ marginBottom: '1.25rem' }}>
        <button type="button" role="tab" aria-selected={mode === 'quick'} className="chip" aria-pressed={mode === 'quick'} onClick={() => handleModeChange('quick')}>
          Đọc nhanh (1 phút)
        </button>
        <button type="button" role="tab" aria-selected={mode === 'explore'} className="chip" aria-pressed={mode === 'explore'} onClick={() => handleModeChange('explore')}>
          Khám phá (5 phút)
        </button>
        <button type="button" role="tab" aria-selected={mode === 'deep'} className="chip" aria-pressed={mode === 'deep'} onClick={() => handleModeChange('deep')}>
          Tìm hiểu chuyên sâu
        </button>
      </div>

      {lessonAssets[0] && <FigureLightbox asset={lessonAssets[0]} />}

      <div className="reader-prose">
        <section aria-label="Tóm tắt cốt lõi">
          <p><strong>Bản chất cốt lõi:</strong> {lesson.quickSummary}</p>
        </section>

        {(mode === 'explore' || mode === 'deep') && (
          <>
            <h2>Bối cảnh và hiện tượng</h2>
            {renderParagraphs(lesson.exploreSections.context)}
            {renderParagraphs(lesson.exploreSections.explanation)}
            {lessonAssets[1] && <FigureLightbox asset={lessonAssets[1]} />}

            <h2>Ví dụ đời thường</h2>
            {renderParagraphs(lesson.exploreSections.everydayExample)}

            <h2>Cơ chế vận hành</h2>
            {renderParagraphs(lesson.exploreSections.mechanism)}

            {lessonAssets[2] && <FigureLightbox asset={lessonAssets[2]} />}

            <h2>Hiểu lầm thường gặp</h2>
            <ul>
              {lesson.exploreSections.commonMisconceptions.map((m, idx) => (
                <li key={idx}>{m}</li>
              ))}
            </ul>

            {mode === 'explore' &&
              lessonAssets.slice(3).map((asset) => <FigureLightbox key={asset.assetId} asset={asset} />)}

            <h2>Ứng dụng và hiện diện trong đời sống</h2>
            <ul>
              {lesson.exploreSections.realWorldApplications.map((appItem, idx) => (
                <li key={idx}>{appItem}</li>
              ))}
            </ul>
          </>
        )}

        {mode === 'deep' && (
          <>
            <h2>Nền tảng lý thuyết</h2>
            {renderParagraphs(lesson.deepLayer.foundationalConcepts)}

            <h2>Phân tích cơ chế chuyên sâu</h2>
            {renderParagraphs(lesson.deepLayer.detailedMechanism)}

            {lessonAssets.slice(3).map((asset) => (
              <FigureLightbox key={asset.assetId} asset={asset} />
            ))}

            <h2>Dữ liệu và bằng chứng thực nghiệm</h2>
            {renderParagraphs(lesson.deepLayer.empiricalData)}
            {renderParagraphs(lesson.deepLayer.keyExperimentsOrMethods)}

            <h2>Quan điểm học thuật và giới hạn kiến thức</h2>
            {renderParagraphs(lesson.deepLayer.scholarlyPerspectives)}
            {renderParagraphs(lesson.deepLayer.limitsAndOpenQuestions)}
          </>
        )}
      </div>

      {/* Contextual Deepening Buttons (Section 22) */}
      <section className="surface-panel" style={{ margin: '1.5rem 0' }} aria-label="Công cụ đào sâu kiến thức">
        <h2 style={{ margin: '0 0 0.65rem 0', fontSize: '1rem' }}>Mở rộng theo nhu cầu</h2>
        <div className="chip-row">
          {(
            [
              ['simpler', 'Giải thích đơn giản hơn'],
              ['everyday', 'Cho ví dụ đời thường'],
              ['visuals', `Xem hình minh họa (${lessonAssets.length})`],
              ['videos', `Xem video (${lessonVideos.length})`],
              ['formula', `Tìm hiểu công thức (${lesson.formulas.length})`],
              ['prereq', 'Kiến thức nền'],
              ['simulation', 'Thử mô phỏng'],
              ['evidence', 'Vì sao điều này đúng?'],
              ['further', 'Tìm hiểu sâu hơn'],
            ] as Array<[DeepenKey, string]>
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              className="chip"
              aria-pressed={activeDeepen === key}
              onClick={() => setActiveDeepen((prev) => (prev === key ? null : key))}
            >
              {label}
            </button>
          ))}
        </div>

        {activeDeepen === 'simpler' && (
          <div className="notice-box" style={{ marginTop: '0.85rem' }}>{lesson.deepeningTools.simplerExplanation}</div>
        )}
        {activeDeepen === 'everyday' && (
          <div className="notice-box" style={{ marginTop: '0.85rem' }}>{lesson.deepeningTools.everydayAnalogy}</div>
        )}
        {activeDeepen === 'evidence' && (
          <div className="notice-box" style={{ marginTop: '0.85rem' }}>{lesson.deepeningTools.whyTrueEvidence}</div>
        )}
        {activeDeepen === 'visuals' && (
          <div style={{ marginTop: '0.85rem' }}>
            {lessonAssets.map((a) => <FigureLightbox key={a.assetId} asset={a} />)}
          </div>
        )}
        {activeDeepen === 'videos' && (
          <div style={{ marginTop: '0.85rem' }}>
            {lessonVideos.length > 0
              ? lessonVideos.map((v) => <PrivacyVideoPlayer key={v.videoId} video={v} />)
              : <p>Bài học này hiện chưa gắn video bổ trợ.</p>}
          </div>
        )}
        {activeDeepen === 'formula' && (
          <div style={{ marginTop: '0.85rem' }}>
            {lesson.formulas.length > 0
              ? lesson.formulas.map((f) => <FormulaBlock key={f.id} formula={f} />)
              : <p>Chủ đề này ưu tiên trực giác định tính và bằng chứng quan sát.</p>}
          </div>
        )}
        {activeDeepen === 'prereq' && (
          <div style={{ marginTop: '0.85rem' }}>
            {relatedSummaries.filter((r) => lesson.prerequisiteLessonIds.includes(r.id)).length > 0 ? (
              <ul>
                {relatedSummaries
                  .filter((r) => lesson.prerequisiteLessonIds.includes(r.id))
                  .map((r) => (
                    <li key={r.id}><Link to={`/lesson/${r.id}`}>{r.title}</Link></li>
                  ))}
              </ul>
            ) : (
              <p style={{ margin: 0 }}>Bài này được viết độc lập, không yêu cầu kiến thức nền trước đó.</p>
            )}
          </div>
        )}
        {activeDeepen === 'simulation' && (
          <div style={{ marginTop: '0.85rem' }}>
            {simSpec ? <SimulationStage spec={simSpec} /> : <p>Chưa có mô phỏng riêng gắn trực tiếp với bài này. Bạn có thể mở 60 mô phỏng tại mục Thí nghiệm.</p>}
          </div>
        )}
        {activeDeepen === 'further' && (
          <div style={{ marginTop: '0.85rem', display: 'grid', gap: '0.6rem' }}>
            <ul style={{ margin: 0, paddingLeft: '1.2rem' }}>
              {lesson.deepeningTools.furtherReadingNotes.map((n, i) => <li key={i}>{n}</li>)}
            </ul>
            <div>
              <button type="button" className="btn btn-sm" onClick={() => void handleCopyGeminiPrompt()}>
                <Copy size={14} aria-hidden="true" />
                <span>{copiedPrompt ? 'Đã sao chép prompt cho Gemini' : 'Sao chép prompt hỏi sâu hơn bằng Gemini'}</span>
              </button>
            </div>
          </div>
        )}
      </section>

      {/* Inline Simulation Preview if attached */}
      {simSpec && activeDeepen !== 'simulation' && (
        <section style={{ margin: '1.5rem 0' }} aria-label="Thí nghiệm tương tác">
          <div className="section-heading">
            <h2 style={{ margin: 0, fontSize: '1.1rem' }}>Phòng thí nghiệm: {simSpec.title}</h2>
            <Link to={`/labs/${simSpec.id}`} className="btn btn-sm">Mở toàn trang</Link>
          </div>
          <SimulationStage spec={simSpec} />
        </section>
      )}

      {/* Quizzes */}
      {quizzes.length > 0 && (
        <section style={{ margin: '1.75rem 0' }} aria-label="Kiểm tra hiểu biết">
          <h2 className="section-heading">Kiểm tra hiểu biết ({quizzes.length} câu)</h2>
          {quizzes.map((q) => (
            <QuizWidget
              key={q.id}
              question={q}
              asset={q.assetId ? assets.find((a) => a.assetId === q.assetId) : undefined}
              simulationId={q.simulationId ?? lesson.simulationId}
              onAnswered={async (question, ok) => {
                await kvDb.quizAttempts.put({
                  id: `${question.id}-${Date.now()}`,
                  questionId: question.id,
                  lessonId: question.lessonId,
                  isCorrect: ok,
                  skillTested: question.skillTested,
                  answeredAt: new Date().toISOString(),
                });
              }}
            />
          ))}
        </section>
      )}

      {/* Personal Notes */}
      <section className="surface-panel" style={{ margin: '1.5rem 0' }} aria-label="Ghi chú cá nhân">
        <h2 style={{ margin: '0 0 0.5rem 0', fontSize: '1rem' }}>Ghi chú của bạn</h2>
        <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
          <input
            type="text"
            className="input"
            value={noteInput}
            onChange={(e) => setNoteInput(e.target.value)}
            placeholder="Ghi lại ý chính hoặc câu hỏi bạn muốn nhớ..."
            style={{ flex: '1 1 240px' }}
          />
          <button type="button" className="btn btn-primary" onClick={() => void handleSaveNote()}>
            Lưu ghi chú
          </button>
        </div>
        {notes.length > 0 && (
          <ul style={{ marginTop: '0.75rem', paddingLeft: '1.2rem' }}>
            {notes.map((n) => (
              <li key={n.id} style={{ marginBottom: '4px' }}>{n.noteText}</li>
            ))}
          </ul>
        )}
      </section>

      {/* Related Lessons */}
      {relatedSummaries.length > 0 && (
        <section style={{ margin: '1.5rem 0' }}>
          <h2 className="section-heading">Kiến thức liên quan</h2>
          <div className="grid-2">
            {relatedSummaries.map((rel) => (
              <Link key={rel.id} to={`/lesson/${rel.id}`} className="surface-panel" style={{ textDecoration: 'none', color: 'inherit' }}>
                <strong>{rel.title}</strong>
                <p style={{ margin: '0.25rem 0 0 0', fontSize: '0.84rem', color: 'var(--ink-secondary)' }}>
                  {rel.quickSummary}
                </p>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* Verified Sources & Claim Verification */}
      <section className="surface-panel" style={{ margin: '1.5rem 0' }} aria-label="Nguồn tham khảo và kiểm chứng">
        <h2 style={{ margin: '0 0 0.6rem 0', fontSize: '1rem' }}>Nguồn tham khảo và hồ sơ kiểm chứng</h2>
        <ul style={{ margin: '0 0 0.9rem 0', paddingLeft: '1.2rem', fontSize: '0.88rem' }}>
          {lessonSources.map((s) => (
            <li key={s.sourceId} style={{ marginBottom: '4px' }}>
              <a href={s.url} target="_blank" rel="noopener noreferrer">{s.title}</a> ({s.organization}, {s.publishedDate}, kiểm tra {s.checkedDate})
            </li>
          ))}
        </ul>

        {claims.length > 0 && (
          <details>
            <summary style={{ cursor: 'pointer', fontSize: '0.88rem', fontWeight: 600 }}>
              Xem chi tiết {claims.length} tuyên bố đã đối chiếu nguồn
            </summary>
            <div style={{ display: 'grid', gap: '0.5rem', marginTop: '0.6rem', fontSize: '0.84rem' }}>
              {claims.map((c) => (
                <div key={c.claimId} style={{ padding: '0.5rem', background: 'var(--bg-surface)', borderRadius: 'var(--radius-sm)' }}>
                  <div><strong>{c.claimId}</strong> ({labelVi(VERIFICATION_STATUS_VI, c.verificationStatus)}, kiểm tra {c.checkedDate}): {c.statement}</div>
                  <div style={{ color: 'var(--ink-secondary)' }}>
                    Nguồn: {c.sourceId} ({c.locator}) | Phạm vi: {c.scope} | Giới hạn: {c.limitationNote}
                  </div>
                </div>
              ))}
            </div>
          </details>
        )}

        <div style={{ marginTop: '0.9rem', paddingTop: '0.75rem', borderTop: '1px solid var(--border-hairline)' }}>
          <button type="button" className="btn btn-sm btn-ghost" onClick={() => setReportOpen((o) => !o)}>
            <Flag size={14} aria-hidden="true" />
            <span>Báo lỗi học liệu</span>
          </button>
          {reportOpen && (
            <div style={{ marginTop: '0.6rem', display: 'grid', gap: '0.5rem' }}>
              <textarea
                rows={3}
                className="input"
                value={reportText}
                onChange={(e) => setReportText(e.target.value)}
                placeholder="Mô tả lỗi kiến thức, trích dẫn hoặc hiển thị (tối thiểu 10 ký tự)..."
              />
              <button type="button" className="btn btn-sm btn-primary" onClick={() => void handleSubmitReport()}>
                Gửi báo lỗi
              </button>
              {reportStatus && <div style={{ fontSize: '0.85rem' }}>{reportStatus}</div>}
            </div>
          )}
        </div>
      </section>
    </article>
  );
}
