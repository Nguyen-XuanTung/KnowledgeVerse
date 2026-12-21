import { BookOpen, Compass, ExternalLink, FileText, Home, Library, Moon, RefreshCw, Search, Settings, Sun } from 'lucide-react';
import { type ReactNode, useEffect, useState, useSyncExternalStore } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { audioEngine } from '../../infrastructure/audioEngine.ts';
import { applyPwaUpdate, subscribePwaUpdate } from '../../infrastructure/pwaUpdater.ts';
import { AudioPlayerBar } from './AudioPlayerBar.tsx';
import { ScrollManager } from './ScrollManager.tsx';

export type ResolvedTheme = 'light' | 'paper' | 'dark';

interface LayoutProps {
  theme: ResolvedTheme;
  onToggleTheme: () => void;
  children: ReactNode;
}

const NAV_ITEMS = [
  { to: '/', label: 'Hôm nay', icon: Home },
  { to: '/explore', label: 'Khám phá', icon: Compass },
  { to: '/anthologies', label: 'Tuyển tập', icon: BookOpen },
  { to: '/library', label: 'Thư viện', icon: Library },
];

const FOOTER_LINKS = [
  ['/labs', 'Mô phỏng'],
  ['/maps', 'Bản đồ'],
  ['/timelines', 'Dòng thời gian'],
  ['/videos', 'Video'],
  ['/settings', 'Sao lưu'],
] as const;

const EXPLORE_PATHS = [
  '/explore', '/category', '/story', '/what-if', '/domain', '/lesson', '/labs', '/videos',
  '/graph', '/timelines', '/maps', '/myths', '/questions', '/paths',
];

function activeSection(pathname: string, search: string): string | undefined {
  if (pathname === '/') return '/';
  if (pathname.startsWith('/antholog')) return '/anthologies';
  if (pathname.startsWith('/story/') && new URLSearchParams(search).has('anthology')) return '/anthologies';
  if (pathname.startsWith('/library')) return '/library';
  return EXPLORE_PATHS.some((path) => pathname.startsWith(path)) ? '/explore' : undefined;
}

function isTyping(target: EventTarget | null): boolean {
  return target instanceof HTMLElement
    && (target.isContentEditable || Boolean(target.closest('input, textarea, select, dialog')));
}

export function Layout({ theme, onToggleTheme, children }: LayoutProps) {
  const location = useLocation();
  const navigate = useNavigate();
  const [updateVersion, setUpdateVersion] = useState<string | null>(null);
  const audioSnap = useSyncExternalStore(audioEngine.subscribe, audioEngine.getSnapshot, audioEngine.getSnapshot);
  const hasAudioBar = audioSnap.status !== 'idle' && Boolean(audioSnap.currentStory);
  const section = activeSection(location.pathname, location.search);

  useEffect(() => subscribePwaUpdate((v) => setUpdateVersion(v)), []);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== '/' || event.ctrlKey || event.metaKey || event.altKey || isTyping(event.target)) return;
      event.preventDefault();
      navigate('/search', { state: { focusSearch: true }, replace: window.location.pathname === '/search' });
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [navigate]);

  const nextThemeLabel =
    theme === 'light'
      ? 'Chuyển sang giao diện Giấy ấm'
      : theme === 'paper'
        ? 'Chuyển sang giao diện Tối'
        : 'Chuyển sang giao diện Sáng';
  const ThemeIcon = theme === 'dark' ? Moon : theme === 'paper' ? FileText : Sun;

  return (
    <div className={`app-shell${hasAudioBar ? ' has-audio-bar' : ''}`}>
      <ScrollManager />
      <a className="skip-link" href="#main-content">Đến nội dung chính</a>
      <header className="app-header">
        <div className="app-header-inner">
          <Link to="/" className="brand-link" aria-label="KnowledgeVerse Trang chủ">
            <img src="/icons/logo.svg" alt="" width={30} height={30} aria-hidden="true" />
            <span className="brand-name">KnowledgeVerse</span>
          </Link>

          <nav className="desktop-nav" aria-label="Điều hướng chính">
            {NAV_ITEMS.map((item) => (
              <Link
                key={item.to}
                to={item.to}
                className="desktop-nav-link"
                aria-current={section === item.to ? 'page' : undefined}
              >
                <span>{item.label}</span>
              </Link>
            ))}
          </nav>

          <div className="header-actions">
            <Link to="/search" state={{ focusSearch: true }} className="icon-btn header-search" aria-label="Tìm bài, chủ đề">
              <Search size={19} aria-hidden="true" />
              <span className="header-search-hint">Tìm bài, chủ đề</span>
              <kbd className="header-search-hint" aria-hidden="true">/</kbd>
            </Link>
            <button
              type="button"
              className="icon-btn"
              onClick={onToggleTheme}
              aria-label={nextThemeLabel}
              title={nextThemeLabel}
            >
              <ThemeIcon size={19} aria-hidden="true" />
            </button>
            <Link to="/settings" className="icon-btn" aria-label="Cài đặt và sao lưu" title="Cài đặt">
              <Settings size={19} aria-hidden="true" />
            </Link>
          </div>
        </div>
      </header>

      <main className="app-main" id="main-content" tabIndex={-1}>
        {updateVersion && (
          <div role="status" aria-live="polite" className="update-banner">
            <span>Phiên bản học liệu mới ({updateVersion}) đã sẵn sàng. Tiến độ đọc cục bộ vẫn được giữ nguyên.</span>
            <button type="button" className="btn btn-sm btn-primary" onClick={applyPwaUpdate}>
              <RefreshCw size={14} aria-hidden="true" />
              <span>Cập nhật ngay</span>
            </button>
          </div>
        )}
        {children}
      </main>

      <footer className="app-footer">
        <p>KnowledgeVerse là thư viện đọc tiếng Việt. Không cần tài khoản; chỗ đọc dở và ghi chú nằm trên thiết bị của bạn.</p>
        <nav aria-label="Liên kết cuối trang">
          <ul>
            {FOOTER_LINKS.map(([to, label]) => <li key={to}><Link to={to}>{label}</Link></li>)}
            <li>
              <a
                href="https://lifehub.hanpath.workers.dev"
                aria-label="Quay lại LifeHub"
                onClick={() => window.dispatchEvent(new Event('kv:flush-progress'))}
              >
                LifeHub <ExternalLink size={14} aria-hidden="true" />
              </a>
            </li>
          </ul>
        </nav>
      </footer>

      <AudioPlayerBar />

      <nav className="bottom-nav" aria-label="Điều hướng di động">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          return (
            <Link
              key={item.to}
              to={item.to}
              className="bottom-nav-link"
              aria-current={section === item.to ? 'page' : undefined}
            >
              <Icon size={20} aria-hidden="true" />
              <span>{item.label}</span>
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
