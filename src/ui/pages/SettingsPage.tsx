import { useEffect, useState, type ChangeEvent } from 'react';
import {
  clearPersonalizationHistory,
  DEFAULT_PREFERENCES,
  exportUserBackup,
  getUserPreferences,
  importUserBackup,
  requestPersistentStorage,
  saveUserPreferences,
} from '../../infrastructure/db.ts';
import {
  fetchCloudSession,
  isCloudActive,
  loginCloudAccount,
  logoutCloudAccount,
  runCloudDeltaSync,
  type CloudSessionState,
} from '../../infrastructure/syncClient.ts';

interface SettingsPageProps {
  onThemePreferenceChange: (theme: 'system' | 'light' | 'paper' | 'dark') => void;
}

export function SettingsPage({ onThemePreferenceChange }: SettingsPageProps) {
  const [prefs, setPrefs] = useState(DEFAULT_PREFERENCES);
  const [storagePersisted, setStoragePersisted] = useState<boolean | null>(null);
  const [importMode, setImportMode] = useState<'merge' | 'replace'>('merge');
  const [cloud, setCloud] = useState<CloudSessionState>({ cloudConfigured: false, authenticated: false });
  const [cloudChecked, setCloudChecked] = useState(false);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [authMode, setAuthMode] = useState<'login' | 'register'>('login');
  const [statusMsg, setStatusMsg] = useState('');

  useEffect(() => {
    void getUserPreferences().then(setPrefs);
    void requestPersistentStorage().then((res) => {
      if (res.supported) setStoragePersisted(res.persisted);
    });
    if (isCloudActive()) {
      void fetchCloudSession().then((s) => {
        setCloud(s);
        setCloudChecked(true);
      });
    }
  }, []);

  const ensureCloudChecked = () => {
    if (!cloudChecked) {
      void fetchCloudSession().then((s) => {
        setCloud(s);
        setCloudChecked(true);
      });
    }
  };

  const handleExport = async () => {
    const bundle = await exportUserBackup();
    const blob = new Blob([JSON.stringify(bundle, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `knowledgeverse-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setStatusMsg('Đã xuất bản sao lưu JSON sạch (không chứa mật khẩu hay mã phiên). Bạn có thể lưu tệp vào máy hoặc Google Drive qua hộp thoại thiết bị.');
  };

  const handleImport = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const res = await importUserBackup(text, importMode);
      const modeLabel = res.mode === 'merge' ? 'hợp nhất an toàn' : 'ghi đè thay thế';
      setStatusMsg(`Đã khôi phục ${res.importedItems} mục từ bản sao lưu theo chế độ ${modeLabel}.`);
      setPrefs(await getUserPreferences());
    } catch (err) {
      const detail = err instanceof Error ? err.message : 'INVALID';
      setStatusMsg(`Tệp sao lưu không hợp lệ (${detail}). Dữ liệu hiện tại được giữ nguyên vẹn.`);
    } finally {
      e.target.value = '';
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
        <h1 className="page-title">Cài đặt đọc và sao lưu cá nhân</h1>
        <p className="page-subtitle">
          Mặc định KnowledgeVerse chạy hoàn toàn cục bộ trên thiết bị mà không cần tài khoản hay đăng nhập. Toàn bộ trạng thái đọc, ghi chú, dấu trang và gói offline nằm trong trình duyệt của bạn.
        </p>
      </header>

      {statusMsg && (
        <div className="notice-box" role="status">{statusMsg}</div>
      )}

      <section className="surface-panel" style={{ display: 'grid', gap: '0.85rem' }}>
        <h2 style={{ margin: 0, fontSize: '1.05rem' }}>Giao diện và đọc bài</h2>
        <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
          {(['system', 'light', 'paper', 'dark'] as const).map((t) => (
            <button
              key={t}
              type="button"
              className="chip"
              aria-pressed={prefs.theme === t}
              onClick={async () => {
                const updated = await saveUserPreferences({
                  theme: t,
                  readerSurface: t === 'paper' ? 'sepia' : 'default',
                });
                document.documentElement.setAttribute('data-reader-surface', t === 'paper' ? 'sepia' : 'default');
                setPrefs(updated);
                onThemePreferenceChange(t);
              }}
            >
              {t === 'system' ? 'Theo hệ thống' : t === 'light' ? 'Sáng Ngà' : t === 'paper' ? 'Giấy ấm' : 'Tối Mực sâu'}
            </button>
          ))}
        </div>

        <div style={{ display: 'grid', gap: '0.6rem' }}>
          <div style={{ fontSize: '0.9rem', fontWeight: 600 }}>Phông chữ đọc mặc định</div>
          <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
            {([
              { id: 'editorial_serif', label: 'Newsreader (Báo chí)' },
              { id: 'book_serif', label: 'Lora (Sách)' },
              { id: 'sans', label: 'Be Vietnam Pro (Hiện đại)' },
            ] as const).map((f) => (
              <button
                key={f.id}
                type="button"
                className="chip"
                aria-pressed={(prefs.readerFontFamily ?? 'editorial_serif') === f.id}
                onClick={async () => {
                  document.documentElement.setAttribute('data-reader-font', f.id);
                  setPrefs(await saveUserPreferences({ readerFontFamily: f.id }));
                }}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>

        <div style={{ display: 'grid', gap: '0.6rem' }}>
          <div style={{ fontSize: '0.9rem', fontWeight: 600 }}>Giãn dòng mặc định</div>
          <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
            {([
              { id: 'compact', label: 'Gọn' },
              { id: 'comfortable', label: 'Thoáng' },
              { id: 'airy', label: 'Rộng rãi' },
            ] as const).map((lh) => (
              <button
                key={lh.id}
                type="button"
                className="chip"
                aria-pressed={(prefs.readerLineHeight ?? 'comfortable') === lh.id}
                onClick={async () => {
                  document.documentElement.setAttribute('data-reader-lh', lh.id);
                  setPrefs(await saveUserPreferences({ readerLineHeight: lh.id }));
                }}
              >
                {lh.label}
              </button>
            ))}
          </div>
        </div>

        <div className="notice-box" style={{ fontSize: '0.86rem' }}>
          <strong>Về chế độ Nghe bài viết miễn phí:</strong> Trình đọc giọng nói sử dụng trực tiếp API giọng đọc có sẵn trên trình duyệt và thiết bị (Web Speech API) nên hoàn toàn miễn phí và giữ riêng tư. Một số trình duyệt trên điện thoại (như Safari trên iOS) có thể dừng đọc khi bạn khóa màn hình.
        </div>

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
            checked={prefs.srsEnabled}
            onChange={async (e) => {
              const updated = await saveUserPreferences({ srsEnabled: e.target.checked });
              setPrefs(updated);
            }}
          />
          <span>Hiện nhắc ôn tập câu hỏi tùy chọn (tắt mặc định để đọc thư giãn)</span>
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

      <section className="surface-panel" style={{ display: 'grid', gap: '0.85rem' }}>
        <h2 style={{ margin: 0, fontSize: '1.05rem' }}>Sao lưu và khôi phục không cần tài khoản</h2>
        <p style={{ margin: 0, fontSize: '0.88rem', color: 'var(--ink-secondary)' }}>
          Xuất toàn bộ tiến độ đọc, lịch sử, bài đã lưu, yêu thích, ghi chú, highlight, bộ sưu tập và lịch sử quiz thành tệp JSON để lưu vào điện thoại, máy tính hoặc tải lên Google Drive cá nhân.
        </p>

        {storagePersisted !== null && (
          <div style={{ fontSize: '0.84rem', color: 'var(--ink-secondary)' }}>
            Lưu trữ bền vững trình duyệt: {storagePersisted ? 'Đã bật bảo vệ ưu tiên (hạn chế tự xóa bộ nhớ đệm, vẫn nên sao lưu JSON định kỳ).' : 'Hoạt động bình thường trên IndexedDB cục bộ (khuyên dùng sao lưu JSON khi đổi máy).'}
          </div>
        )}

        <div className="chip-row" role="radiogroup" aria-label="Chế độ nhập bản sao lưu">
          <button
            type="button"
            className="chip"
            role="radio"
            aria-checked={importMode === 'merge'}
            onClick={() => setImportMode('merge')}
          >
            Hợp nhất dữ liệu (Khuyên dùng)
          </button>
          <button
            type="button"
            className="chip"
            role="radio"
            aria-checked={importMode === 'replace'}
            onClick={() => setImportMode('replace')}
          >
            Ghi đè toàn bộ
          </button>
        </div>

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
              setStatusMsg('Đã xóa lịch sử gợi ý trên thiết bị.');
            }}
          >
            Xóa lịch sử gợi ý
          </button>
        </div>
      </section>

      <details
        className="surface-panel"
        onToggle={(e) => {
          if ((e.currentTarget as HTMLDetailsElement).open) {
            ensureCloudChecked();
          }
        }}
      >
        <summary style={{ cursor: 'pointer', fontWeight: 600, fontSize: '1rem' }}>
          Tùy chọn nâng cao: Đồng bộ đám mây giữa nhiều thiết bị
        </summary>
        <div style={{ display: 'grid', gap: '0.75rem', marginTop: '0.85rem' }}>
          <p style={{ margin: 0, fontSize: '0.86rem', color: 'var(--ink-secondary)' }}>
            Không bắt buộc đối với người đọc một thiết bị. Chỉ dùng khi bạn chủ động muốn đồng bộ tiến độ giữa điện thoại và máy tính qua tài khoản riêng.
          </p>
          {!cloudChecked ? (
            <div style={{ fontSize: '0.86rem', color: 'var(--ink-secondary)' }}>
              Đang kiểm tra khả năng kết nối đồng bộ đám mây...
            </div>
          ) : !cloud.cloudConfigured ? (
            <div className="notice-box">
              Chế độ đọc cục bộ đang hoạt động đầy đủ. Tính năng đồng bộ đám mây hiện không được bật trên môi trường này.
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
                    setStatusMsg('Đã đăng xuất đồng bộ đám mây. Chế độ đọc cục bộ vẫn giữ nguyên.');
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
        </div>
      </details>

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
