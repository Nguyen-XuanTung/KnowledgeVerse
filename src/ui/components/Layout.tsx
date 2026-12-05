import { Compass, ExternalLink, Home, Library, Moon, RefreshCw, Search, Settings, Sparkles, Sun } from 'lucide-react';
import { type ReactNode, useEffect, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { applyPwaUpdate, subscribePwaUpdate } from '../../infrastructure/pwaUpdater.ts';

interface LayoutProps {
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
  children: ReactNode;
}

const NAV_ITEMS = [
  { to: '/', label: 'Hôm nay', icon: Home, end: true },
  { to: '/explore', label: 'Khám phá', icon: Compass, end: false },
  { to: '/what-if', label: 'Nếu như', icon: Sparkles, end: false },
  { to: '/library', label: 'Thư viện', icon: Library, end: false },
];

export function Layout({ theme, onToggleTheme, children }: LayoutProps) {
  const location = useLocation();
  const [updateVersion, setUpdateVersion] = useState<string | null>(null);

  useEffect(() => subscribePwaUpdate((v) => setUpdateVersion(v)), []);
  const isExploreGroup =
    location.pathname.startsWith('/explore') ||
    location.pathname.startsWith('/domain') ||
    location.pathname.startsWith('/lesson') ||
    location.pathname.startsWith('/labs') ||
    location.pathname.startsWith('/videos') ||
    location.pathname.startsWith('/graph') ||
    location.pathname.startsWith('/timelines') ||
    location.pathname.startsWith('/maps') ||
    location.pathname.startsWith('/myths') ||
    location.pathname.startsWith('/questions') ||
    location.pathname.startsWith('/paths');

  return (
    <div className="app-shell">
      <header className="app-header">
        <div className="app-header-inner">
          <Link to="/" className="brand-link" aria-label="KnowledgeVerse Trang chủ">
            <img src="/icons/logo.svg" alt="" width={28} height={28} aria-hidden="true" />
            <span className="brand-name">KnowledgeVerse</span>
          </Link>

          <nav className="desktop-nav" aria-label="Điều hướng chính">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active =
                item.to === '/explore'
                  ? isExploreGroup
                  : item.end
                    ? location.pathname === item.to
                    : location.pathname.startsWith(item.to);
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  className="desktop-nav-link"
                  aria-current={active ? 'page' : undefined}
                >
                  <Icon size={17} aria-hidden="true" />
                  <span>{item.label}</span>
                </NavLink>
              );
            })}
          </nav>

          <div className="header-actions">
            <Link to="/search" className="icon-btn" aria-label="Tìm kiếm tri thức">
              <Search size={18} aria-hidden="true" />
              <span className="sr-only">Tìm kiếm</span>
            </Link>
            <button
              type="button"
              className="icon-btn"
              onClick={onToggleTheme}
              aria-label={theme === 'dark' ? 'Chuyển sang giao diện sáng' : 'Chuyển sang giao diện tối'}
            >
              {theme === 'dark' ? <Sun size={18} aria-hidden="true" /> : <Moon size={18} aria-hidden="true" />}
            </button>
            <Link to="/settings" className="icon-btn" aria-label="Cài đặt và đồng bộ">
              <Settings size={18} aria-hidden="true" />
            </Link>
            <a
              href="https://lifehub.hanpath.workers.dev"
              className="icon-btn"
              aria-label="Quay lại LifeHub"
              title="LifeHub"
              onClick={() => window.dispatchEvent(new Event('kv:flush-progress'))}
            >
              <ExternalLink size={18} aria-hidden="true" />
            </a>
          </div>
        </div>
      </header>

      <main className="app-main" id="main-content">
        {updateVersion && (
          <div
            role="status"
            aria-live="polite"
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '0.75rem',
              padding: '0.65rem 0.9rem',
              marginBottom: '0.9rem',
              borderRadius: 'var(--radius-sm)',
              border: '1px solid var(--accent-primary)',
              background: 'var(--bg-surface)',
              fontSize: '0.88rem',
            }}
          >
            <span>Phiên bản học liệu mới ({updateVersion}) đã sẵn sàng. Tiến độ cục bộ vẫn được giữ nguyên.</span>
            <button type="button" className="btn btn-sm btn-primary" onClick={applyPwaUpdate}>
              <RefreshCw size={14} aria-hidden="true" />
              <span>Cập nhật ngay</span>
            </button>
          </div>
        )}
        {children}
      </main>

      <nav className="bottom-nav" aria-label="Điều hướng di động">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active =
            item.to === '/explore'
              ? isExploreGroup
              : item.end
                ? location.pathname === item.to
                : location.pathname.startsWith(item.to);
          return (
            <NavLink
              key={item.to}
              to={item.to}
              className="bottom-nav-link"
              aria-current={active ? 'page' : undefined}
            >
              <Icon size={20} aria-hidden="true" />
              <span>{item.label}</span>
            </NavLink>
          );
        })}
      </nav>
    </div>
  );
}
