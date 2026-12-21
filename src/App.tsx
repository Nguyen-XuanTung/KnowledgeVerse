import { lazy, Suspense, useEffect, useState } from 'react';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { audioEngine } from './infrastructure/audioEngine.ts';
import { ensureDefaultLocalState, getUserPreferences, kvDb, requestPersistentStorage, saveUserPreferences } from './infrastructure/db.ts';
import { initializeReadingProfile, isReadOnlyProfile, recheckAccountProfile, watchReadingProfile } from './infrastructure/readingProfile.ts';
import { Layout, type ResolvedTheme } from './ui/components/Layout.tsx';
import { PageLoading } from './ui/components/PageState.tsx';

export type ThemePreference = 'system' | 'light' | 'paper' | 'dark';

const TodayPage = lazy(() => import('./ui/pages/TodayPage.tsx').then((m) => ({ default: m.TodayPage })));
const ExplorePage = lazy(() => import('./ui/pages/ExplorePage.tsx').then((m) => ({ default: m.ExplorePage })));
const CategoryPage = lazy(() => import('./ui/pages/CategoryPage.tsx').then((m) => ({ default: m.CategoryPage })));
const StoryReaderPage = lazy(() => import('./ui/pages/StoryReaderPage.tsx').then((m) => ({ default: m.StoryReaderPage })));
const AnthologiesPage = lazy(() => import('./ui/pages/AnthologiesPage.tsx').then((m) => ({ default: m.AnthologiesPage })));
const AnthologyDetailPage = lazy(() => import('./ui/pages/AnthologyDetailPage.tsx').then((m) => ({ default: m.AnthologyDetailPage })));
const WhatIfPage = lazy(() => import('./ui/pages/WhatIfPage.tsx').then((m) => ({ default: m.WhatIfPage })));
const WhatIfReaderPage = lazy(() => import('./ui/pages/WhatIfReaderPage.tsx').then((m) => ({ default: m.WhatIfReaderPage })));
const DomainPage = lazy(() => import('./ui/pages/DomainPage.tsx').then((m) => ({ default: m.DomainPage })));
const LessonReaderPage = lazy(() => import('./ui/pages/LessonReaderPage.tsx').then((m) => ({ default: m.LessonReaderPage })));
const LabsPage = lazy(() => import('./ui/pages/LabsPage.tsx').then((m) => ({ default: m.LabsPage })));
const LabDetailPage = lazy(() => import('./ui/pages/LabDetailPage.tsx').then((m) => ({ default: m.LabDetailPage })));
const VideoExplorerPage = lazy(() => import('./ui/pages/VideoExplorerPage.tsx').then((m) => ({ default: m.VideoExplorerPage })));
const GraphPage = lazy(() => import('./ui/pages/GraphPage.tsx').then((m) => ({ default: m.GraphPage })));
const TimelinePage = lazy(() => import('./ui/pages/TimelinePage.tsx').then((m) => ({ default: m.TimelinePage })));
const WorldExplorerPage = lazy(() => import('./ui/pages/WorldExplorerPage.tsx').then((m) => ({ default: m.WorldExplorerPage })));
const MythsPage = lazy(() => import('./ui/pages/MythsPage.tsx').then((m) => ({ default: m.MythsPage })));
const BigQuestionsPage = lazy(() => import('./ui/pages/BigQuestionsPage.tsx').then((m) => ({ default: m.BigQuestionsPage })));
const PathsPage = lazy(() => import('./ui/pages/PathsPage.tsx').then((m) => ({ default: m.PathsPage })));
const QuizReviewPage = lazy(() => import('./ui/pages/QuizReviewPage.tsx').then((m) => ({ default: m.QuizReviewPage })));
const SearchPage = lazy(() => import('./ui/pages/SearchPage.tsx').then((m) => ({ default: m.SearchPage })));
const LibraryPage = lazy(() => import('./ui/pages/LibraryPage.tsx').then((m) => ({ default: m.LibraryPage })));
const SettingsPage = lazy(() => import('./ui/pages/SettingsPage.tsx').then((m) => ({ default: m.SettingsPage })));

// The browser chrome continues the page canvas (--bg-canvas in tokens.css).
const THEME_COLORS: Record<ResolvedTheme, string> = { light: '#F9F7F1', paper: '#F3EAD7', dark: '#131614' };

function resolveTheme(pref: ThemePreference): ResolvedTheme {
  if (pref === 'light' || pref === 'paper' || pref === 'dark') return pref;
  if (typeof window !== 'undefined' && window.matchMedia('(prefers-color-scheme: dark)').matches) {
    return 'dark';
  }
  return 'light';
}

function getInitialThemePref(): ThemePreference {
  if (typeof window === 'undefined') return 'system';
  try {
    const saved = window.localStorage.getItem('kv_theme');
    return saved === 'light' || saved === 'paper' || saved === 'dark' ? saved : 'system';
  } catch {
    return 'system';
  }
}

export function App() {
  const [themePref, setThemePref] = useState<ThemePreference>(getInitialThemePref);
  const [storageUnavailable, setStorageUnavailable] = useState(false);
  const [profileReady, setProfileReady] = useState(false);
  const [profileProblem, setProfileProblem] = useState(false);
  const effectiveTheme = resolveTheme(themePref);

  useEffect(() => {
    let mounted = true;
    const stopAudio = () => audioEngine.stop();
    window.addEventListener('pagehide', stopAudio);
    const unwatch = watchReadingProfile(() => {
      stopAudio();
      setProfileReady(false);
      setProfileProblem(true);
    });
    void initializeReadingProfile().then(() => {
      if (!mounted) return;
      setProfileReady(true);
      if (!isReadOnlyProfile()) void requestPersistentStorage();
    }).catch(() => {
      if (mounted) setProfileProblem(true);
    });
    return () => {
      mounted = false;
      unwatch();
      window.removeEventListener('pagehide', stopAudio);
    };
  }, []);

  useEffect(() => {
    if (!profileReady) return;
    void ensureDefaultLocalState().then(() =>
      getUserPreferences().then((prefs) => {
        if (kvDb.accountId || prefs.theme !== 'system') setThemePref(prefs.theme);
        document.documentElement.setAttribute('data-font-size', prefs.fontSize);
        document.documentElement.setAttribute('data-reader-font', prefs.readerFontFamily ?? 'editorial_serif');
        document.documentElement.setAttribute('data-reader-lh', prefs.readerLineHeight ?? 'comfortable');
        if (prefs.readerSurface && prefs.readerSurface !== 'default') {
          document.documentElement.setAttribute('data-reader-surface', prefs.readerSurface);
        }
        if (prefs.readerWidth && prefs.readerWidth !== 'standard') {
          document.documentElement.setAttribute('data-reader-width', prefs.readerWidth);
        }
      }),
    ).catch(() => setStorageUnavailable(true));
  }, [profileReady]);

  useEffect(() => {
    if (!profileReady) return;
    const runAutoSync = () => {
      if (kvDb.accountId) {
        void import('./infrastructure/syncClient.ts').then((mod) => mod.tryAutoCloudSync(true));
      }
    };
    const handleVisibility = () => {
      if (document.visibilityState === 'visible') {
        void recheckAccountProfile().then(runAutoSync).catch(() => {});
      }
    };
    const handleThemeEvent = (e: Event) => {
      const detail = (e as CustomEvent<ThemePreference>).detail;
      if (detail) setThemePref(detail);
    };
    window.addEventListener('kv:theme-changed', handleThemeEvent);
    window.addEventListener('online', runAutoSync);
    document.addEventListener('visibilitychange', handleVisibility);
    runAutoSync();
    return () => {
      window.removeEventListener('kv:theme-changed', handleThemeEvent);
      window.removeEventListener('online', runAutoSync);
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, [profileReady]);

  useEffect(() => {
    const resolved = resolveTheme(themePref);
    document.documentElement.setAttribute('data-theme', resolved);
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', THEME_COLORS[resolved]);
    if (!profileReady || kvDb.accountId || isReadOnlyProfile()) return;
    try {
      if (themePref === 'system') {
        window.localStorage.removeItem('kv_theme');
      } else {
        window.localStorage.setItem('kv_theme', themePref);
      }
    } catch {
      // The startup cache is optional; preferences are saved in IndexedDB.
    }
  }, [profileReady, themePref]);

  const handleToggleTheme = async () => {
    const next: ResolvedTheme =
      effectiveTheme === 'light' ? 'paper' : effectiveTheme === 'paper' ? 'dark' : 'light';
    document.documentElement.setAttribute('data-theme', next);
    setThemePref(next);
    try {
      await saveUserPreferences({ theme: next, readerSurface: next === 'paper' ? 'sepia' : 'default' });
    } catch {
      setStorageUnavailable(true);
    }
  };

  if (!profileReady) {
    return (
      <main className="boot-screen">
        <img src="/icons/logo.svg" alt="" width={44} height={44} />
        <p role="status">{profileProblem ? 'Chưa mở được hồ sơ đọc. Dữ liệu trên máy vẫn được giữ.' : 'Đang mở hồ sơ đọc…'}</p>
        {profileProblem && (
          <button className="btn" type="button" onClick={() => window.location.reload()}>Tải lại</button>
        )}
      </main>
    );
  }

  return (
    <BrowserRouter>
      <Layout theme={effectiveTheme} onToggleTheme={() => void handleToggleTheme()}>
        {storageUnavailable && (
          <p className="notice-box" role="status">
            Bạn vẫn có thể đọc, nhưng trình duyệt đang không cho lưu tiến độ và ghi chú.
          </p>
        )}
        <Suspense fallback={<PageLoading label="Đang tải trang..." />}>
          <Routes>
            <Route path="/" element={<TodayPage />} />
            <Route path="/explore" element={<ExplorePage />} />
            <Route path="/category/:slug" element={<CategoryPage />} />
            <Route path="/story/:slugOrId" element={<StoryReaderPage />} />
            <Route path="/anthologies" element={<AnthologiesPage />} />
            <Route path="/anthology/:slugOrId" element={<AnthologyDetailPage />} />
            <Route path="/what-if" element={<WhatIfPage />} />
            <Route path="/what-if/:slugOrId" element={<WhatIfReaderPage />} />
            <Route path="/domain/:domainId" element={<DomainPage />} />
            <Route path="/lesson/:lessonId" element={<LessonReaderPage />} />
            <Route path="/labs" element={<LabsPage />} />
            <Route path="/labs/:simId" element={<LabDetailPage />} />
            <Route path="/videos" element={<VideoExplorerPage />} />
            <Route path="/graph" element={<GraphPage />} />
            <Route path="/timelines" element={<TimelinePage />} />
            <Route path="/maps" element={<WorldExplorerPage />} />
            <Route path="/myths" element={<MythsPage />} />
            <Route path="/questions" element={<BigQuestionsPage />} />
            <Route path="/paths" element={<PathsPage />} />
            <Route path="/review" element={<QuizReviewPage />} />
            <Route path="/search" element={<SearchPage />} />
            <Route path="/library" element={<LibraryPage />} />
            <Route path="/settings" element={<SettingsPage onThemePreferenceChange={setThemePref} />} />
            <Route path="*" element={<TodayPage />} />
          </Routes>
        </Suspense>
      </Layout>
    </BrowserRouter>
  );
}
