import {
  ArrowLeft,
  ArrowRight,
  Bookmark,
  Check,
  CheckCircle2,
  Download,
  Flag,
  Heart,
  Maximize2,
  Minimize2,
  RotateCcw,
  Share2,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { resolveReadingStatus, type ReadingLayer } from '../../domain/reading/readingStateEngine.ts';
import type {
  AssetRecord,
  ClaimRecord,
  LessonProgress,
  QuizQuestion,
  SourceRecord,
  VideoRecord,
  WhatIfArticle,
  WhatIfGroup,
} from '../../domain/schemas/index.ts';
import type { LessonSummary } from '../../domain/recommendation/discoveryEngine.ts';
import { contentClient, isContentUnavailableOffline, type WhatIfSummary } from '../../infrastructure/contentClient.ts';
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
import { CalculationBlock } from '../components/CalculationBlock.tsx';
import { FigureLightbox } from '../components/FigureLightbox.tsx';
import { PrivacyVideoPlayer } from '../components/PrivacyVideoPlayer.tsx';
import { QuizWidget } from '../components/QuizWidget.tsx';
import { ReadingStatusBadge } from '../components/ReadingStatusBadge.tsx';
import { SimulationStage } from '../components/SimulationStage.tsx';
import {
  EPISTEMIC_LABELS_VI,
  FEASIBILITY_LABELS_VI,
  KNOWLEDGE_RELATION_VI,
  labelVi,
  VERIFICATION_STATUS_VI,
} from '../utils/labelsVi.ts';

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

export function WhatIfReaderPage() {
  const { slugOrId = '' } = useParams();
  const [article, setArticle] = useState<WhatIfArticle | null>(null);
  const [group, setGroup] = useState<WhatIfGroup | null>(null);
  const [quizzes, setQuizzes] = useState<QuizQuestion[]>([]);
  const [claims, setClaims] = useState<ClaimRecord[]>([]);
  const [assets, setAssets] = useState<AssetRecord[]>([]);
  const [videos, setVideos] = useState<VideoRecord[]>([]);
  const [sources, setSources] = useState<SourceRecord[]>([]);
  const [lessonIndex, setLessonIndex] = useState<LessonSummary[]>([]);
  const [nextArticle, setNextArticle] = useState<WhatIfSummary | null>(null);

  const [mode, setMode] = useState<ReadingLayer>('explore');
  const [fontSize, setFontSize] = useState<'sm' | 'md' | 'lg' | 'xl'>('md');
  const [surface, setSurface] = useState<'default' | 'sepia'>('default');
  const [readerWidth, setReaderWidth] = useState<'standard' | 'wide'>('standard');
  const [zenMode, setZenMode] = useState(false);
  const [autoMarkRead, setAutoMarkRead] = useState(false);

  const [progress, setProgress] = useState<LessonProgress | undefined>(undefined);
  const [scrollPct, setScrollPct] = useState(0);
  const [bookmarked, setBookmarked] = useState(false);
  const [offlineSaved, setOfflineSaved] = useState(false);
  const [offlineBusy, setOfflineBusy] = useState(false);
  const [offlineError, setOfflineError] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [loadAttempt, setLoadAttempt] = useState(0);
  const [shareCopied, setShareCopied] = useState(false);
  const [noteInput, setNoteInput] = useState('');
  const [highlightInput, setHighlightInput] = useState('');
  const [notes, setNotes] = useState<Array<{ id: string; highlightText?: string; noteText: string; updatedAt: string }>>([]);
  const [showShortAnswer, setShowShortAnswer] = useState(true);
  const [reportOpen, setReportOpen] = useState(false);
  const [reportText, setReportText] = useState('');
  const [reportStatus, setReportStatus] = useState('');
  const [loading, setLoading] = useState(true);

  const activeSecondsBufferRef = useRef(0);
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

    Promise.all([
      contentClient.getWhatIfBySlugOrId(slugOrId),
      contentClient.getWhatIfIndex(),
      contentClient.getRegistries(),
      contentClient.getLessonIndex(),
      kvDb.preferences.get('user'),
    ])
      .then(async ([res, wiIdx, reg, lesIdx, prefRow]) => {
        if (!mounted) return;
        if (!res) {
          setArticle(null);
          setLoading(false);
          return;
        }
        const [bm, savedNotes, savedProg] = await Promise.all([
          kvDb.bookmarks.get(res.article.id),
          kvDb.notes.where('lessonId').equals(res.article.id).toArray(),
          kvDb.progress.get(res.article.id),
        ]);
        if (!mounted) return;

        setArticle(res.article);
        setGroup(res.group);
        setQuizzes(res.quizzes);
        setClaims(res.claims);
        setAssets(reg.assets);
        setVideos(reg.videos);
        setSources(reg.sources);
        setLessonIndex(lesIdx);
        setProgress(savedProg);
        setBookmarked(Boolean(bm));
        setNotes(savedNotes);
        void kvDb.offlinePacks.get(`what_if:${res.article.id}`).then(isOfflinePackAvailable).then((available) => {
          if (mounted) setOfflineSaved(available);
        }).catch(() => {});

        const sameGroupList = wiIdx.articles.filter((a) => a.groupId === res.article.groupId && a.id !== res.article.id);
        setNextArticle(sameGroupList[0] ?? wiIdx.articles.find((a) => a.id !== res.article.id) ?? null);

        if (prefRow) {
          if (prefRow.fontSize) {
            setFontSize(prefRow.fontSize);
            document.documentElement.setAttribute('data-font-size', prefRow.fontSize);
          }
          const surf = prefRow.readerSurface ?? 'default';
          setSurface(surf);
          document.documentElement.setAttribute('data-reader-surface', surf);
          const wid = prefRow.readerWidth ?? 'standard';
          setReaderWidth(wid);
          document.documentElement.setAttribute('data-reader-width', wid);
          if (typeof prefRow.zenMode === 'boolean') {
            setZenMode(prefRow.zenMode);
          }
          setAutoMarkRead(Boolean(prefRow.autoMarkRead));
        }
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
        setArticle(null);
        setLoadError(isContentUnavailableOffline(error)
          ? 'Bài này chưa có trên thiết bị. Kết nối mạng để mở và lưu ngoại tuyến.'
          : 'Chưa mở được bài viết. Kiểm tra kết nối và thử lại.');
        setLoading(false);
      });

    return () => {
      mounted = false;
    };
  }, [slugOrId, loadAttempt]);

  useEffect(() => {
    if (!article) return;
    let timer: ReturnType<typeof setTimeout> | null = null;
    const computeRatio = () => {
      const docH = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      return Math.min(1, Math.max(0, window.scrollY / docH));
    };

    const tickInterval = setInterval(() => {
      if (document.visibilityState === 'visible') {
        activeSecondsBufferRef.current += 1;
      }
    }, 1000);

    const flushNow = () => {
      if (timer) {
        clearTimeout(timer);
        timer = null;
      }
      const deltaSec = activeSecondsBufferRef.current;
      activeSecondsBufferRef.current = 0;
      void saveReadingProgress({
        contentId: article.id,
        contentType: 'what_if',
        layer: mode,
        scrollRatio: computeRatio(),
        deltaActiveSeconds: deltaSec,
        contentRevision: article.revision,
        autoMarkRead,
      }).then((next) => setProgress(next));
    };

    const onScroll = () => {
      if (restoringScrollRef.current) return;
      const ratio = computeRatio();
      setScrollPct(Math.round(ratio * 100));
      if (timer) clearTimeout(timer);
      timer = setTimeout(flushNow, 450);
    };

    const onVisibilityChange = () => {
      if (document.visibilityState === 'hidden') flushNow();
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
  }, [article, mode, autoMarkRead]);

  const articleAssets = useMemo(() => {
    if (!article) return [];
    const ids = [article.heroAssetId, ...article.visualAssetIds.filter((id) => id !== article.heroAssetId)];
    return ids.map((id) => assets.find((a) => a.assetId === id)).filter((a): a is AssetRecord => Boolean(a));
  }, [article, assets]);

  const articleVideos = useMemo(
    () => (article ? videos.filter((v) => article.videoIds.includes(v.videoId)) : []),
    [article, videos],
  );
  const articleSources = useMemo(
    () => (article ? sources.filter((s) => article.sourceIds.includes(s.sourceId)) : []),
    [article, sources],
  );
  const lessonMap = useMemo(() => new Map(lessonIndex.map((l) => [l.id, l])), [lessonIndex]);
  const simSpec = article?.simulationId ? getSimulationSpec(article.simulationId) : undefined;
  const readingStatus = resolveReadingStatus(progress);

  const handleToggleRead = async () => {
    if (!article) return;
    const next =
      readingStatus === 'read'
        ? await markUnreadManual({ contentId: article.id, contentType: 'what_if' })
        : await markReadManual({
            contentId: article.id,
            contentType: 'what_if',
            layer: mode,
            contentRevision: article.revision,
          });
    setProgress(next);
  };

  const handleCaptureSelection = () => {
    const sel = window.getSelection()?.toString().trim() ?? '';
    if (sel) setHighlightInput(sel.slice(0, 600));
  };

  const handleSaveNote = async () => {
    if (!article || (!noteInput.trim() && !highlightInput.trim())) return;
    const now = new Date().toISOString();
    const entry = {
      id: `${article.id}-${crypto.randomUUID()}`,
      lessonId: article.id,
      ...(highlightInput.trim() ? { highlightText: highlightInput.trim() } : {}),
      noteText: noteInput.trim() || highlightInput.trim(),
      createdAt: now,
      updatedAt: now,
    };
    await kvDb.notes.put(entry);
    setNotes((prev) => [entry, ...prev]);
    setNoteInput('');
    setHighlightInput('');
  };

  const handleBookmark = async () => {
    if (!article) return;
    if (bookmarked) {
      await kvDb.bookmarks.delete(article.id);
      setBookmarked(false);
    } else {
      await kvDb.bookmarks.put({ id: article.id, kind: 'what_if', updatedAt: new Date().toISOString() });
      setBookmarked(true);
    }
  };

  const handleDownloadOffline = async () => {
    if (!article || offlineBusy) return;
    setOfflineBusy(true);
    setOfflineError(false);
    try {
      await downloadOfflinePack({
        packId: `what_if:${article.id}`,
        title: article.question,
        kind: 'lesson',
        domainIds: [article.primaryDomainId],
        whatIfGroupIds: [article.groupId],
        assetIds: [article.heroAssetId, ...article.visualAssetIds, ...quizzes.flatMap((quiz) => quiz.assetId ? [quiz.assetId] : [])],
      });
      setOfflineSaved(true);
    } catch {
      setOfflineError(true);
    } finally {
      setOfflineBusy(false);
    }
  };

  const handleShare = async () => {
    if (!article || !navigator.clipboard) return;
    await navigator.clipboard.writeText(`${window.location.origin}/what-if/${article.slug}`);
    setShareCopied(true);
    setTimeout(() => setShareCopied(false), 2000);
  };

  if (loading) return <div className="surface-panel">Đang tải bài viết Nếu như...</div>;
  if (!article) {
    return (
      <div className="surface-panel">
        <p>{loadError ?? 'Không tìm thấy bài What If? này.'}</p>
        {loadError && <button type="button" className="btn" onClick={() => setLoadAttempt((attempt) => attempt + 1)}>Thử lại</button>}
        <Link to="/what-if" className="btn btn-primary">Về chuyên mục Nếu như</Link>
      </div>
    );
  }

  return (
    <article className="reader-shell">
      <div className="reading-progress-bar" style={{ width: `${scrollPct}%` }} aria-hidden="true" />

      {zenMode && (
        <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: '0.75rem' }}>
          <button
            type="button"
            className="btn btn-sm btn-primary"
            onClick={() => {
              setZenMode(false);
              void saveUserPreferences({ zenMode: false });
            }}
          >
            <Minimize2 size={14} aria-hidden="true" />
            <span>Thoát chế độ Chỉ đọc</span>
          </button>
        </div>
      )}

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap', marginBottom: '0.9rem' }}>
        <Link to={group ? `/what-if?group=${group.id}` : '/what-if'} className="btn btn-sm btn-ghost">
          <ArrowLeft size={15} aria-hidden="true" />
          <span>{group?.title ?? 'Chuyên mục Nếu như'}</span>
        </Link>

        <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap', alignItems: 'center' }}>
          <div role="group" aria-label="Cỡ chữ" className="chip-row">
            {(['sm', 'md', 'lg', 'xl'] as const).map((sz) => (
              <button
                key={sz}
                type="button"
                className="chip"
                aria-pressed={fontSize === sz}
                onClick={async () => {
                  setFontSize(sz);
                  document.documentElement.setAttribute('data-font-size', sz);
                  await saveUserPreferences({ fontSize: sz });
                }}
              >
                {sz.toUpperCase()}
              </button>
            ))}
          </div>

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

          <button
            type="button"
            className="btn btn-sm"
            onClick={async () => {
              const nextW = readerWidth === 'wide' ? 'standard' : 'wide';
              setReaderWidth(nextW);
              document.documentElement.setAttribute('data-reader-width', nextW);
              await saveUserPreferences({ readerWidth: nextW });
            }}
          >
            <span>{readerWidth === 'wide' ? 'Khổ chuẩn' : 'Khổ rộng'}</span>
          </button>

          <button
            type="button"
            className="btn btn-sm"
            onClick={() => {
              const nextZen = !zenMode;
              setZenMode(nextZen);
              void saveUserPreferences({ zenMode: nextZen });
            }}
          >
            <Maximize2 size={14} aria-hidden="true" />
            <span>Chỉ đọc</span>
          </button>
        </div>
      </div>

      <header className="page-header" style={{ marginBottom: '1rem' }}>
        <div className="chip-row" style={{ marginBottom: '0.55rem' }}>
          <ReadingStatusBadge progress={progress} currentRevision={article.revision} />
          <span className="badge">{labelVi(FEASIBILITY_LABELS_VI, article.feasibilityCategory)}</span>
          <span className="badge">{labelVi(EPISTEMIC_LABELS_VI, article.epistemicStatus)}</span>
          <span className="badge">{article.readingMinutesQuick}p / {article.readingMinutesExplore}p / {article.readingMinutesDeep}p</span>
        </div>
        <h1 className="page-title">{article.question}</h1>
        <p className="page-subtitle">{article.hypothesisSummary}</p>

        {article.cautionNotice && (
          <div className="notice-box notice-warning" style={{ marginTop: '0.75rem' }}>
            {article.cautionNotice}
          </div>
        )}

        <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', marginTop: '0.9rem' }}>
          <button
            type="button"
            className={readingStatus === 'read' ? 'btn btn-sm' : 'btn btn-sm btn-primary'}
            onClick={() => void handleToggleRead()}
          >
            <CheckCircle2 size={15} aria-hidden="true" />
            <span>{readingStatus === 'read' ? 'Bỏ đánh dấu đã đọc' : 'Đánh dấu đã đọc'}</span>
          </button>
          <button type="button" className="btn btn-sm" onClick={() => void handleBookmark()}>
            <Bookmark size={15} aria-hidden="true" />
            <span>{bookmarked ? 'Đã lưu' : 'Lưu bài'}</span>
          </button>
          <button
            type="button"
            className="btn btn-sm"
            aria-pressed={Boolean(progress?.readAgain)}
            onClick={async () => setProgress(await toggleContentReadAgain(article.id))}
          >
            <RotateCcw size={14} aria-hidden="true" />
            <span>{progress?.readAgain ? 'Đã đánh dấu đọc lại' : 'Muốn đọc lại'}</span>
          </button>
          <button
            type="button"
            className="btn btn-sm"
            aria-pressed={Boolean(progress?.favorite)}
            onClick={async () => setProgress(await toggleContentFavorite(article.id))}
          >
            <Heart size={14} aria-hidden="true" />
            <span>{progress?.favorite ? 'Đã thích' : 'Yêu thích'}</span>
          </button>
          <button type="button" className="btn btn-sm" disabled={offlineBusy} onClick={() => void handleDownloadOffline()}>
            {offlineSaved ? <Check size={14} aria-hidden="true" /> : <Download size={14} aria-hidden="true" />}
            <span>{offlineSaved ? 'Đã lưu ngoại tuyến' : offlineBusy ? 'Đang tải…' : 'Lưu ngoại tuyến'}</span>

          </button>
          {offlineError && <p role="status">Chưa lưu đủ nội dung để đọc ngoại tuyến. Thử lại nhé.</p>}
          <button type="button" className="btn btn-sm btn-ghost" onClick={() => void handleShare()}>
            <Share2 size={14} aria-hidden="true" />
            <span>{shareCopied ? 'Đã sao chép liên kết' : 'Chia sẻ'}</span>
          </button>
        </div>
      </header>

      <div className="chip-row" role="tablist" aria-label="Mức độ đọc bài" style={{ marginBottom: '1.1rem' }}>
        <button
          type="button"
          role="tab"
          aria-selected={mode === 'quick'}
          className="chip"
          onClick={() => {
            setMode('quick');
            void saveReadingProgress({
              contentId: article.id,
              contentType: 'what_if',
              layer: 'quick',
              scrollRatio: scrollPct / 100,
              contentRevision: article.revision,
            }).then(setProgress);
          }}
        >
          Đọc nhanh ({article.readingMinutesQuick} phút)
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={mode === 'explore'}
          className="chip"
          onClick={() => {
            setMode('explore');
            void saveReadingProgress({
              contentId: article.id,
              contentType: 'what_if',
              layer: 'explore',
              scrollRatio: scrollPct / 100,
              contentRevision: article.revision,
            }).then(setProgress);
          }}
        >
          Khám phá ({article.readingMinutesExplore} phút)
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={mode === 'deep'}
          className="chip"
          onClick={() => {
            setMode('deep');
            void saveReadingProgress({
              contentId: article.id,
              contentType: 'what_if',
              layer: 'deep',
              scrollRatio: scrollPct / 100,
              contentRevision: article.revision,
            }).then(setProgress);
          }}
        >
          Chuyên sâu ({article.readingMinutesDeep} phút)
        </button>
      </div>

      <details className="surface-panel" style={{ marginBottom: '1rem' }}>
        <summary style={{ cursor: 'pointer', fontWeight: 600, fontSize: '0.92rem' }}>Mục lục bài viết</summary>
        <nav aria-label="Mục lục bài What If?" style={{ marginTop: '0.5rem', display: 'flex', flexWrap: 'wrap', gap: '0.75rem', fontSize: '0.88rem' }}>
          <a href="#wi-assumptions">Giả định phân tích</a>
          <a href="#wi-answer">Trả lời ngắn</a>
          {mode !== 'quick' && <a href="#wi-science">Giải thích khoa học</a>}
          {article.calculationBlock && <a href="#wi-calc">Ước lượng & tính toán</a>}
          {mode === 'deep' && <a href="#wi-deep">Phân tích chuyên sâu & giới hạn</a>}
          {simSpec && <a href="#wi-sim">Mô phỏng tương tác</a>}
          {quizzes.length > 0 && <a href="#wi-quiz">Kiểm tra hiểu biết</a>}
        </nav>
      </details>

      {article.predictions && article.predictions.length > 0 && (
        <details className="surface-panel" style={{ marginBottom: '1rem' }}>
          <summary style={{ cursor: 'pointer', fontWeight: 600, fontSize: '0.94rem' }}>
            Dự đoán trước khi đọc ({article.predictions.length} khả năng để bạn tự suy nghĩ)
          </summary>
          <div style={{ display: 'grid', gap: '0.5rem', marginTop: '0.65rem' }}>
            {article.predictions.map((pr, idx) => (
              <details key={idx} style={{ padding: '0.5rem 0.7rem', background: 'var(--bg-surface)', borderRadius: 'var(--radius-sm)' }}>
                <summary style={{ cursor: 'pointer', fontWeight: 500 }}>{pr.label}</summary>
                <p style={{ margin: '0.4rem 0 0 0', fontSize: '0.9rem', color: 'var(--ink-secondary)' }}>
                  {pr.verdictVi}
                </p>
              </details>
            ))}
          </div>
        </details>
      )}

      {articleAssets[0] && <FigureLightbox asset={articleAssets[0]} />}

      <div className="reader-prose">
        <section id="wi-assumptions" style={{ marginBottom: '1rem' }}>
          <h2>Giả định tình huống</h2>
          <p><strong>Điều gì thay đổi:</strong> {article.assumptions.changed.join('; ')}</p>
          <p><strong>Điều gì giữ nguyên:</strong> {article.assumptions.unchanged.join('; ')}</p>
          <p><strong>Định luật áp dụng:</strong> {article.physicalLaws.join(', ')}</p>
        </section>

        <section id="wi-answer" className="notice-box" style={{ marginBottom: '1.25rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.5rem', marginBottom: '0.35rem' }}>
            <strong>Trả lời ngắn</strong>
            <button type="button" className="btn btn-sm btn-ghost" onClick={() => setShowShortAnswer((s) => !s)}>
              {showShortAnswer ? 'Ẩn để tự nghĩ' : 'Xem kết quả'}
            </button>
          </div>
          {showShortAnswer && <p style={{ margin: 0 }}>{article.shortAnswer}</p>}
        </section>

        <section>
          {renderParagraphs(article.quickLayer)}
        </section>

        {(mode === 'explore' || mode === 'deep') && (
          <section id="wi-science">
            <h2>Trực giác ban đầu</h2>
            {renderParagraphs(article.exploreLayer.intuition)}
            {articleAssets[1] && <FigureLightbox asset={articleAssets[1]} />}

            <h2>Cơ chế khoa học từng bước</h2>
            {renderParagraphs(article.exploreLayer.mechanism)}
            {articleAssets[2] && <FigureLightbox asset={articleAssets[2]} />}

            <h2>Hệ quả đáng chú ý</h2>
            {renderParagraphs(article.exploreLayer.consequences)}
            {article.exploreLayer.surprisingFinding && (
              <div className="notice-box" style={{ margin: '1rem 0' }}>
                <strong>Điều bất ngờ:</strong> {article.exploreLayer.surprisingFinding}
              </div>
            )}
            {articleAssets.slice(3).map((asset) => (
              <FigureLightbox key={asset.assetId} asset={asset} />
            ))}
          </section>
        )}

        {article.calculationBlock && mode !== 'quick' && (
          <div id="wi-calc">
            <CalculationBlock spec={article.calculationBlock} parameters={article.assumptions.parameters} />
          </div>
        )}

        {mode === 'deep' && (
          <section id="wi-deep">
            <h2>Mô hình toán học và suy diễn chuyên sâu</h2>
            {renderParagraphs(article.deepLayer.modelAndDerivations)}

            <h2>Độ nhạy tham số và các trường hợp biên</h2>
            {renderParagraphs(article.deepLayer.sensitivityAndEdgeCases)}

            <h2>Những kịch bản khác</h2>
            <ul>
              {article.deepLayer.alternativeScenarios.map((sc, i) => (
                <li key={i}>{sc}</li>
              ))}
            </ul>

            <h2>Giới hạn của mô hình</h2>
            {renderParagraphs(article.deepLayer.limitations)}
          </section>
        )}
      </div>

      {simSpec && (
        <section id="wi-sim" style={{ margin: '1.5rem 0' }} aria-label="Mô phỏng tương tác What If">
          <div className="section-heading">
            <h2 style={{ margin: 0, fontSize: '1.1rem' }}>Mô phỏng kiểm chứng: {simSpec.title}</h2>
            <Link to={`/labs/${simSpec.id}`} className="btn btn-sm">Mở toàn trang</Link>
          </div>
          <SimulationStage spec={simSpec} />
        </section>
      )}

      {articleVideos.length > 0 && (
        <section style={{ margin: '1.5rem 0' }} aria-label="Video liên quan">
          <h2 className="section-heading">Video liên quan ({articleVideos.length})</h2>
          {articleVideos.map((v) => (
            <PrivacyVideoPlayer key={v.videoId} video={v} />
          ))}
        </section>
      )}

      {quizzes.length > 0 && (
        <section id="wi-quiz" style={{ margin: '1.75rem 0' }} aria-label="Kiểm tra hiểu biết">
          <h2 className="section-heading">Kiểm tra hiểu biết ({quizzes.length} câu)</h2>
          {quizzes.map((q) => (
            <QuizWidget
              key={q.id}
              question={q}
              asset={q.assetId ? assets.find((a) => a.assetId === q.assetId) : undefined}
              simulationId={q.simulationId ?? article.simulationId}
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

      <section className="surface-panel" style={{ margin: '1.5rem 0' }} aria-label="Highlight và ghi chú">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap', marginBottom: '0.5rem' }}>
          <h2 style={{ margin: 0, fontSize: '1rem' }}>Highlight và ghi chú cá nhân</h2>
          <button type="button" className="btn btn-sm" onClick={handleCaptureSelection}>
            Lấy đoạn đang bôi đen
          </button>
        </div>
        {highlightInput && (
          <blockquote style={{ margin: '0 0 0.5rem 0', padding: '0.45rem 0.75rem', borderLeft: '3px solid var(--accent-primary)', background: 'var(--bg-surface)', fontSize: '0.88rem' }}>
            {highlightInput}
          </blockquote>
        )}
        <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
          <input
            type="text"
            className="input"
            value={noteInput}
            onChange={(e) => setNoteInput(e.target.value)}
            placeholder="Ghi chú ý tưởng hoặc thắc mắc của bạn..."
            style={{ flex: '1 1 240px' }}
          />
          <button type="button" className="btn btn-primary" onClick={() => void handleSaveNote()}>
            Lưu ghi chú
          </button>
        </div>
        {notes.length > 0 && (
          <ul style={{ marginTop: '0.75rem', paddingLeft: '1.2rem' }}>
            {notes.map((n) => (
              <li key={n.id} style={{ marginBottom: '6px' }}>
                {n.highlightText && <div style={{ fontSize: '0.84rem', color: 'var(--ink-secondary)', fontStyle: 'italic' }}>"{n.highlightText}"</div>}
                <div>{n.noteText}</div>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="surface-panel" style={{ margin: '1.25rem 0', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
        <button type="button" className="btn btn-primary" onClick={() => void handleToggleRead()}>
          <CheckCircle2 size={16} aria-hidden="true" />
          <span>{readingStatus === 'read' ? 'Đã đọc xong (Bấm để bỏ đánh dấu)' : 'Hoàn thành: Đánh dấu đã đọc'}</span>
        </button>
        {nextArticle && (
          <Link to={`/what-if/${nextArticle.slug}`} className="btn">
            <span>Bài tiếp theo: {nextArticle.question}</span>
            <ArrowRight size={15} aria-hidden="true" />
          </Link>
        )}
      </section>

      {article.knowledgeLinks.length > 0 && (
        <section style={{ margin: '1.5rem 0' }} aria-label="Kiến thức học được">
          <h2 className="section-heading">Kiến thức nền tảng liên kết</h2>
          <div className="grid-2">
            {article.knowledgeLinks.map((lnk) => {
              const target = lessonMap.get(lnk.lessonId);
              return (
                <Link key={lnk.lessonId} to={`/lesson/${lnk.lessonId}`} className="surface-panel" style={{ textDecoration: 'none', color: 'inherit', display: 'grid', gap: '0.25rem' }}>
                  <span className="badge" style={{ width: 'fit-content' }}>{labelVi(KNOWLEDGE_RELATION_VI, lnk.relation)}</span>
                  <strong>{target?.title ?? lnk.lessonId}</strong>
                  <span style={{ fontSize: '0.84rem', color: 'var(--ink-secondary)' }}>{lnk.noteVi}</span>
                </Link>
              );
            })}
          </div>
        </section>
      )}

      <section className="surface-panel" style={{ margin: '1.5rem 0' }} aria-label="Nguồn tham khảo và kiểm chứng">
        <h2 style={{ margin: '0 0 0.6rem 0', fontSize: '1rem' }}>Nguồn tham khảo và đối chiếu ({labelVi(VERIFICATION_STATUS_VI, article.verificationStatus)})</h2>
        <ul style={{ margin: '0 0 0.9rem 0', paddingLeft: '1.2rem', fontSize: '0.88rem' }}>
          {articleSources.map((s) => (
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
                  <div><strong>{c.claimId}</strong> ({labelVi(VERIFICATION_STATUS_VI, c.verificationStatus)}): {c.statement}</div>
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
            <span>Báo lỗi khoa học hoặc chính tả</span>
          </button>
          {reportOpen && (
            <div style={{ marginTop: '0.6rem', display: 'grid', gap: '0.5rem' }}>
              <textarea
                rows={3}
                className="input"
                value={reportText}
                onChange={(e) => setReportText(e.target.value)}
                placeholder="Mô tả chi tiết lỗi hoặc nguồn đối chiếu bổ sung (tối thiểu 10 ký tự)..."
              />
              <button
                type="button"
                className="btn btn-sm btn-primary"
                onClick={async () => {
                  if (reportText.trim().length < 10) return;
                  const resp = await fetch('/api/v1/reports', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                      targetType: 'what_if',
                      targetId: article.id,
                      category: 'factual_error',
                      description: reportText.trim(),
                    }),
                  });
                  setReportStatus(resp.ok ? 'Đã ghi nhận phản hồi. Cảm ơn bạn.' : 'Không thể gửi lúc này.');
                  if (resp.ok) setReportText('');
                }}
              >
                Gửi phản hồi
              </button>
              {reportStatus && <div style={{ fontSize: '0.86rem' }}>{reportStatus}</div>}
            </div>
          )}
        </div>
      </section>
    </article>
  );
}
