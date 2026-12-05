import { useEffect, useState, type ChangeEvent } from 'react';
import {
  clearPersonalizationHistory,
  DEFAULT_PREFERENCES,
  exportUserBackup,
  getUserPreferences,
  importUserBackup,
  saveUserPreferences,
} from '../../infrastructure/db.ts';
import {
  fetchCloudSession,
  loginCloudAccount,
  logoutCloudAccount,
  runCloudDeltaSync,
  type CloudSessionState,
} from '../../infrastructure/syncClient.ts';

interface SettingsPageProps {
  onThemePreferenceChange: (theme: 'system' | 'light' | 'dark') => void;
}

export function SettingsPage({ onThemePreferenceChange }: SettingsPageProps) {
  const [prefs, setPrefs] = useState(DEFAULT_PREFERENCES);
  const [cloud, setCloud] = useState<CloudSessionState>({ cloudConfigured: false, authenticated: false });
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [authMode, setAuthMode] = useState<'login' | 'register'>('login');
  const [statusMsg, setStatusMsg] = useState('');

  useEffect(() => {
    getUserPreferences().then(setPrefs);
    fetchCloudSession().then(setCloud);
  }, []);

  const handleExport = async () => {
    const bundle = await exportUserBackup();
    const blob = new Blob([JSON.stringify(bundle, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `knowledgeverse-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setStatusMsg('Đã xuất bản sao lưu JSON thành công.');
  };

  const handleImport = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const res = await importUserBackup(text);
      setStatusMsg(`Đã khôi phục ${res.importedItems} mục từ bản sao lưu.`);
    } catch (err) {
      setStatusMsg(err instanceof Error ? err.message : 'Tệp sao lưu không hợp lệ.');
    }
  };

  const handleAuthSubmit = async () => {
    try {
      const next = await loginCloudAccount(authMode, username, password);
      setCloud(next);
      setPassword('');
      if (next.csrfToken) {
        const res = await runCloudDeltaSync(next.csrfToken);
        setStatusMsg(
          `Đăng nhập và đồng bộ thành công (${res.pushed} mục gửi/hợp nhất, ${res.pulled} mục từ đám mây).`,
        );
      } else {
        setStatusMsg('Đăng nhập thành công. Bạn có thể đồng bộ dữ liệu giữa các thiết bị.');
      }
    } catch (err) {
      setStatusMsg(err instanceof Error ? err.message : 'Đăng nhập thất bại.');
    }
  };

  const handleSyncNow = async () => {
    if (!cloud.csrfToken) return;
    try {
      const res = await runCloudDeltaSync(cloud.csrfToken);
      setStatusMsg(`Đã đồng bộ xong (${res.pushed} mục gửi/hợp nhất, ${res.pulled} mục từ đám mây).`);
    } catch (err) {
      setStatusMsg(err instanceof Error ? err.message : 'Đồng bộ thất bại.');
    }
  };

  return (
    <div style={{ display: 'grid', gap: '1.25rem' }}>
      <header className="page-header" style={{ marginBottom: 0 }}>
        <h1 className="page-title">Cài đặt, sao lưu và đồng bộ</h1>
        <p className="page-subtitle">
          Toàn bộ tiến độ học được lưu cục bộ trên trình duyệt theo mặc định và không gửi dữ liệu cá nhân ra bên ngoài khi chưa kích hoạt đồng bộ.
        </p>
      </header>

      {statusMsg && (
        <div className="notice-box" role="status">{statusMsg}</div>
      )}

      <section className="surface-panel" style={{ display: 'grid', gap: '0.85rem' }}>
        <h2 style={{ margin: 0, fontSize: '1.05rem' }}>Giao diện và đọc bài</h2>
        <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
          {(['system', 'light', 'dark'] as const).map((t) => (
            <button
              key={t}
              type="button"
              className="chip"
              aria-pressed={prefs.theme === t}
              onClick={async () => {
                const updated = await saveUserPreferences({ theme: t });
                setPrefs(updated);
                onThemePreferenceChange(t);
              }}
            >
              {t === 'system' ? 'Theo hệ thống' : t === 'light' ? 'Nền sáng' : 'Nền tối'}
            </button>
          ))}
        </div>

        <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', minHeight: '44px' }}>
          <input
            type="checkbox"
            checked={prefs.srsEnabled}
            onChange={async (e) => {
              const updated = await saveUserPreferences({ srsEnabled: e.target.checked });
              setPrefs(updated);
            }}
          />
          <span>Bật nhắc ôn kiến thức theo lịch lặp lại ngắt quãng</span>
        </label>

        <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', minHeight: '44px' }}>
          <input
            type="checkbox"
            checked={Boolean(prefs.autoMarkRead)}
            onChange={async (e) => {
              const updated = await saveUserPreferences({ autoMarkRead: e.target.checked });
              setPrefs(updated);
            }}
          />
          <span>Tự động đánh dấu đã đọc khi đọc hết bài và dành thời gian đọc thực tế</span>
        </label>

        <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', minHeight: '44px' }}>
          <input
            type="checkbox"
            checked={(prefs.readerSurface ?? 'default') === 'sepia'}
            onChange={async (e) => {
              const nextSurf = e.target.checked ? 'sepia' : 'default';
              document.documentElement.setAttribute('data-reader-surface', nextSurf);
              const updated = await saveUserPreferences({ readerSurface: nextSurf });
              setPrefs(updated);
            }}
          />
          <span>Dùng nền đọc dịu mắt (Sepia) khi đọc bài dài</span>
        </label>

        <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', minHeight: '44px' }}>
          <input
            type="checkbox"
            checked={Boolean(prefs.hideReadingStats)}
            onChange={async (e) => {
              const updated = await saveUserPreferences({ hideReadingStats: e.target.checked });
              setPrefs(updated);
            }}
          />
          <span>Ẩn phần thống kê đọc trong Thư viện cá nhân</span>
        </label>
      </section>

      <section className="surface-panel" style={{ display: 'grid', gap: '0.75rem' }}>
        <h2 style={{ margin: 0, fontSize: '1.05rem' }}>Sao lưu và khôi phục dữ liệu cá nhân</h2>
        <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap', alignItems: 'center' }}>
          <button type="button" className="btn btn-primary" onClick={() => void handleExport()}>
            Xuất file sao lưu (.json)
          </button>
          <label className="btn" style={{ cursor: 'pointer' }}>
            <span>Nhập file sao lưu</span>
            <input type="file" accept="application/json" onChange={(e) => void handleImport(e)} style={{ display: 'none' }} />
          </label>
          <button
            type="button"
            className="btn"
            onClick={async () => {
              await clearPersonalizationHistory();
              setStatusMsg('Đã xóa lịch sử cá nhân hóa gợi ý trên thiết bị.');
            }}
          >
            Xóa lịch sử gợi ý
          </button>
        </div>
      </section>

      <section className="surface-panel" style={{ display: 'grid', gap: '0.75rem' }}>
        <h2 style={{ margin: 0, fontSize: '1.05rem' }}>Đồng bộ đám mây (Cloudflare D1)</h2>
        {!cloud.cloudConfigured ? (
          <div className="notice-box">
            <strong>Chế độ khách đang hoạt động:</strong> Máy chủ đồng bộ đám mây chưa bật khóa xác thực (`AUTH_SECRET`), nên API đồng bộ được khóa an toàn để bảo vệ quyền riêng tư. Bạn vẫn dùng được toàn bộ bài học, mô phỏng, quiz và sao lưu JSON trên thiết bị.
          </div>
        ) : cloud.authenticated ? (
          <div style={{ display: 'grid', gap: '0.6rem' }}>
            <div>Đang đăng nhập: <strong>{cloud.user?.displayName}</strong> ({cloud.user?.username})</div>
            <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
              <button type="button" className="btn btn-primary" onClick={() => void handleSyncNow()}>Đồng bộ ngay</button>
              <button
                type="button"
                className="btn"
                onClick={async () => {
                  await logoutCloudAccount();
                  setCloud({ cloudConfigured: true, authenticated: false });
                  setStatusMsg('Đã đăng xuất.');
                }}
              >
                Đăng xuất
              </button>
            </div>
          </div>
        ) : (
          <div style={{ display: 'grid', gap: '0.6rem', maxWidth: '380px' }}>
            <div className="chip-row">
              <button type="button" className="chip" aria-pressed={authMode === 'login'} onClick={() => setAuthMode('login')}>Đăng nhập</button>
              <button type="button" className="chip" aria-pressed={authMode === 'register'} onClick={() => setAuthMode('register')}>Tạo tài khoản</button>
            </div>
            <input type="text" className="input" placeholder="Tên đăng nhập" value={username} onChange={(e) => setUsername(e.target.value)} />
            <input type="password" className="input" placeholder="Mật khẩu (>= 8 ký tự)" value={password} onChange={(e) => setPassword(e.target.value)} />
            <button type="button" className="btn btn-primary" onClick={() => void handleAuthSubmit()}>
              {authMode === 'login' ? 'Đăng nhập đồng bộ' : 'Đăng ký tài khoản'}
            </button>
          </div>
        )}
      </section>

      <section className="surface-panel" style={{ fontSize: '0.88rem', color: 'var(--ink-secondary)' }}>
        <h2 style={{ margin: '0 0 0.4rem 0', fontSize: '1.05rem', color: 'var(--ink-primary)' }}>Quyền riêng tư và bản quyền</h2>
        <p style={{ margin: '0 0 0.4rem 0' }}>
          KnowledgeVerse không dùng trình theo dõi hành vi bên thứ ba mặc định. Trình phát YouTube chỉ tải khi bạn chủ động bấm xem qua miền tăng cường quyền riêng tư youtube-nocookie.com.
        </p>
        <p style={{ margin: 0 }}>
          Nội dung giáo dục do KnowledgeVerse biên soạn tách biệt rõ với tư liệu bên thứ ba (Public Domain, CC0, CC BY, CC BY-SA và liên kết/nhúng hợp lệ).
        </p>
      </section>
    </div>
  );
}
