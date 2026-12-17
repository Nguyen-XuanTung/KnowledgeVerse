import { useEffect, useRef, useState, type ChangeEvent } from 'react';
import type { UserBackupBundle } from '../../domain/schemas/user.ts';
import {
  clearPersonalizationHistory,
  DEFAULT_PREFERENCES,
  exportUserBackup,
  getUserPreferences,
  hasUnassignedLegacyData,
  importUserBackup,
  MAX_BACKUP_BYTES,
  parseUserBackup,
  requestPersistentStorage,
  saveUserPreferences,
} from '../../infrastructure/db.ts';
import {
  assertCurrentProfile, fetchCloudSession, getProfileUser, isReadOnlyProfile,
  loginReadingProfile, logoutReadingProfile, recheckAccountProfile,
} from '../../infrastructure/readingProfile.ts';
import {
  exportSyncConflicts, getCloudSyncStatus, runCloudDeltaSync, setCloudSyncEnabled,
} from '../../infrastructure/syncClient.ts';

function downloadJson(data: unknown, filename: string): void {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

interface BackupPreview {
  bundle: UserBackupBundle;
  filename: string;
  mode: 'merge' | 'replace';
  accountId?: string;
  destination: string;
}

interface SettingsPageProps {
  onThemePreferenceChange: (theme: 'system' | 'light' | 'paper' | 'dark') => void;
}

export function SettingsPage({ onThemePreferenceChange }: SettingsPageProps) {
  const [prefs, setPrefs] = useState(DEFAULT_PREFERENCES);
  const [storagePersisted, setStoragePersisted] = useState<boolean | null>(null);
  const [importMode, setImportMode] = useState<'merge' | 'replace'>('merge');
  const user = getProfileUser();
  const [cloudConfigured, setCloudConfigured] = useState<boolean | null>(null);
  const [sync, setSync] = useState({ enabled: false, conflicts: 0, pending: 0, blocked: 0 });
  const [unassignedLegacy, setUnassignedLegacy] = useState(false);
  const [backupPreview, setBackupPreview] = useState<BackupPreview | null>(null);
  const [restoring, setRestoring] = useState(false);
  const restoreSelection = useRef(0);
  const [cloudBusy, setCloudBusy] = useState(false);
  const [cloudMessage, setCloudMessage] = useState('');
  const [confirmClear, setConfirmClear] = useState(false);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [authMode, setAuthMode] = useState<'login' | 'register'>('login');
  const [statusMsg, setStatusMsg] = useState('');

  useEffect(() => {
    void getUserPreferences().then(setPrefs).catch(() => {});
    void requestPersistentStorage().then((res) => {
      if (res.supported) setStoragePersisted(res.persisted);
    });
    void hasUnassignedLegacyData().then(setUnassignedLegacy).catch(() => {});
  }, []);

  const checkCloud = async () => {
    if (user) {
      setSync(await getCloudSyncStatus());
    } else {
      setCloudConfigured((await fetchCloudSession()).cloudConfigured);
    }
  };

  const handleExport = async () => {
    try {
      downloadJson(await exportUserBackup(), `knowledgeverse-backup-${new Date().toISOString().slice(0, 10)}.json`);
      setStatusMsg('Đã xuất bản sao lưu của hồ sơ đang mở.');
    } catch {
      setStatusMsg('Chưa thể xuất bản sao lưu. Dữ liệu trên máy vẫn được giữ.');
    }
  };

  const restore = async (preview: BackupPreview) => {
    setRestoring(true);
    setStatusMsg('');
    try {
      const res = await importUserBackup(preview.bundle, preview.mode, () => assertCurrentProfile(preview.accountId));
      const modeLabel = res.mode === 'merge' ? 'hợp nhất an toàn' : 'ghi đè';
      const syncNotice = preview.accountId ? ' Đồng bộ đang tạm dừng. Dữ liệu chỉ lưu trên máy cho tới khi bạn bật lại.' : '';
      setStatusMsg(`Đã khôi phục ${res.importedItems} mục (${modeLabel}) vào hồ sơ ${preview.destination}.${syncNotice}`);
      setBackupPreview(null);
      void getUserPreferences().then(setPrefs).catch(() => {});
      if (preview.accountId) void getCloudSyncStatus().then(setSync).catch(() => {});
    } catch (err) {
      const detail = err instanceof Error ? err.message : 'không ghi được bản sao';
      setStatusMsg(`Không thể khôi phục bản sao (${detail}). Dữ liệu hiện tại được giữ nguyên.`);
    } finally {
      setRestoring(false);
    }
  };

  const handleImport = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const selection = ++restoreSelection.current;
    const mode = user ? 'merge' : importMode;
    const accountId = user?.id;
    const destination = user?.username ?? 'Khách';
    setBackupPreview(null);
    setStatusMsg('');
    try {
      if (file.size > MAX_BACKUP_BYTES) throw new Error('tệp vượt quá 5 MB');
      const bundle = parseUserBackup(await file.text());
      if (restoreSelection.current !== selection) return;
      assertCurrentProfile(accountId);
      setBackupPreview({ bundle, filename: file.name, mode, accountId, destination });
    } catch {
      if (restoreSelection.current === selection) {
        setStatusMsg('Không thể đọc bản sao. Hãy chọn tệp JSON KnowledgeVerse hợp lệ, tối đa 5 MB. Dữ liệu hiện tại được giữ nguyên.');
      }
    }
  };

  const handleAuthSubmit = async () => {
    setCloudBusy(true);
    setCloudMessage('');
    try {
      await loginReadingProfile(authMode, username, password);
      setPassword('');
    } catch (err) {
      setCloudMessage(err instanceof Error ? err.message : 'Chưa mở được hồ sơ tài khoản.');
    } finally {
      setCloudBusy(false);
    }
  };

  const handleSyncNow = async () => {
    setCloudBusy(true);
    setCloudMessage('');
    try {
      if (!sync.enabled) await setCloudSyncEnabled(true);
      const result = await runCloudDeltaSync();
      const pending = result.pending ? ` Còn ${result.pending} thay đổi trên máy chờ gửi.` : '';
      setPrefs(await getUserPreferences());
      setCloudMessage(`Đã gửi ${result.pushed} và nhận ${result.pulled} mục.${pending}`);
    } catch (err) {
      setCloudMessage(err instanceof Error ? err.message : 'Không thể đồng bộ. Các thay đổi được giữ trên máy.');
    } finally {
      await getCloudSyncStatus().then(setSync).catch(() => {});
      setCloudBusy(false);
    }
  };

  const handlePauseSync = async () => {
    try {
      await setCloudSyncEnabled(false);
      setSync(await getCloudSyncStatus());
      setCloudMessage('Đã tạm dừng đồng bộ. Dữ liệu vẫn lưu trong hồ sơ này.');
    } catch {
      setCloudMessage('Chưa tạm dừng được đồng bộ.');
    }
  };

  const handleLogout = async () => {
    setCloudBusy(true);
    try {
      await logoutReadingProfile();
    } catch {
      setCloudMessage('Chưa đăng xuất được. Hãy kiểm tra kết nối và thử lại.');
      await recheckAccountProfile().catch(() => {});
    } finally {
      setCloudBusy(false);
    }
  };

  return (
    <div style={{ display: 'grid', gap: '1.25rem' }}>
      <header className="page-header" style={{ marginBottom: 0 }}>
        <h1 className="page-title">Cài đặt đọc và sao lưu cá nhân</h1>
        <p className="page-subtitle">
          Hồ sơ đang mở: <strong>{user ? user.username : 'Khách'}</strong>.
          Tiến độ đọc, ghi chú và dấu trang được lưu riêng cho hồ sơ này.
        </p>
      </header>

      {unassignedLegacy && (
        <p className="notice-box">
          Dữ liệu của bản cũ vẫn còn trên trình duyệt. Vì không xác minh được chủ hồ sơ, ứng dụng
          không mở hay đồng bộ kho cũ. Nếu từng xuất bản sao từ KnowledgeVerse 2.0, hãy nhập tệp
          vào đúng hồ sơ ở mục Sao lưu. Nếu chưa có bản sao, đừng xóa dữ liệu trang web hoặc hồ sơ trình duyệt.
        </p>
      )}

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
        <h2 style={{ margin: 0, fontSize: '1.05rem' }}>Sao lưu và khôi phục</h2>
        <p style={{ margin: 0, fontSize: '0.88rem', color: 'var(--ink-secondary)' }}>
          Bạn có thể nhập tệp JSON đã xuất từ KnowledgeVerse 2.0 hoặc 3.0. Mở đúng hồ sơ trước khi nhập.
          Chọn hồ sơ Khách nếu chỉ muốn giữ dữ liệu trong trình duyệt mà không dùng tài khoản.
        </p>

        {storagePersisted !== null && (
          <div style={{ fontSize: '0.84rem', color: 'var(--ink-secondary)' }}>
            Lưu trữ bền vững trình duyệt: {storagePersisted ? 'Đã bật bảo vệ ưu tiên (hạn chế tự xóa bộ nhớ đệm, vẫn nên sao lưu JSON định kỳ).' : 'Hoạt động bình thường trên IndexedDB cục bộ (khuyên dùng sao lưu JSON khi đổi máy).'}
          </div>
        )}

        {!user && <div className="chip-row" role="radiogroup" aria-label="Chế độ nhập bản sao lưu">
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
            Ghi đè hồ sơ khách
          </button>
        </div>}

        <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap', alignItems: 'center' }}>
          <button type="button" className="btn btn-primary" onClick={() => void handleExport()}>
            Xuất file sao lưu (.json)
          </button>
          <label className="btn" style={{ cursor: 'pointer' }}>
            <span>Nhập file sao lưu</span>
            <input type="file" accept="application/json,.json" onChange={(e) => void handleImport(e)}
              disabled={restoring || isReadOnlyProfile()} style={{ display: 'none' }} />
          </label>
          <button
            type="button"
            className="btn"
            aria-expanded={confirmClear}
            onClick={() => setConfirmClear(!confirmClear)}
          >
            Xóa tiến độ đọc và lịch sử làm bài
          </button>
        </div>
        {backupPreview && (
          <section className="notice-box" aria-label="Xác nhận khôi phục">
            <p>Hồ sơ nhận: <strong>{backupPreview.destination}</strong>.</p>
            <p>
              Tệp <strong>{backupPreview.filename}</strong> có {backupPreview.bundle.progress.length} tiến độ,
              {' '}{backupPreview.bundle.notes.length} ghi chú và {backupPreview.bundle.bookmarks.length} dấu trang.
              Tệp không ghi tên chủ hồ sơ. Chỉ tiếp tục nếu đây là bản sao của bạn và bạn đã mở đúng hồ sơ.
            </p>
            {backupPreview.mode === 'replace' && (
              <p>Tệp sẽ thay thế dữ liệu đọc hiện có của hồ sơ Khách. Hãy xuất riêng một bản nếu muốn giữ dữ liệu đó.</p>
            )}
            {backupPreview.accountId ? (
              <p>Bản sao chỉ nhập vào máy. Muốn gửi dữ liệu lên tài khoản, bạn phải bật đồng bộ lại sau khi nhập.</p>
            ) : (
              <p>Ai dùng hồ sơ Khách trên trình duyệt này cũng có thể đọc dữ liệu đã nhập vào đó.</p>
            )}
            <div className="chip-row">
              <button type="button" className="btn" disabled={restoring} onClick={() => setBackupPreview(null)}>Hủy khôi phục</button>
              <button type="button" className="btn" disabled={restoring} onClick={() => void restore(backupPreview)}>
                {backupPreview.mode === 'replace' ? 'Xác nhận ghi đè hồ sơ khách' : 'Xác nhận hợp nhất bản sao'}
              </button>
            </div>
          </section>
        )}
        {confirmClear && (
          <div className="notice-box">
            <p>
              Bạn sẽ mất tiến độ đọc, các dấu yêu thích, lịch sử trả lời và tùy chọn gợi ý trên trình duyệt này.
              Ghi chú và dấu trang vẫn còn. {user && 'Tiến độ đã xóa sẽ được cập nhật sang thiết bị khác khi đồng bộ.'}
            </p>
            <div className="chip-row">
              <button type="button" className="btn" onClick={() => setConfirmClear(false)}>Hủy</button>
              <button
                type="button"
                className="btn"
                onClick={async () => {
                  setConfirmClear(false);
                  try {
                    await clearPersonalizationHistory();
                    setPrefs(await getUserPreferences());
                    setStatusMsg('Đã xóa tiến độ đọc, dấu yêu thích, lịch sử trả lời và tùy chọn gợi ý trên trình duyệt này.');
                  } catch {
                    setStatusMsg('Không thể xóa lịch sử. Hãy kiểm tra quyền lưu trữ của trình duyệt.');
                  }
                }}
              >
                Xác nhận xóa
              </button>
            </div>
          </div>
        )}
      </section>

      <details
        className="surface-panel"
        onToggle={(e) => {
          if ((e.currentTarget as HTMLDetailsElement).open && !cloudBusy) {
            setCloudMessage('');
            void checkCloud().catch(() => setCloudMessage('Chưa đọc được trạng thái đồng bộ.'));
          }
        }}
      >
        <summary style={{ cursor: 'pointer', fontWeight: 600, fontSize: '1rem' }}>
          Tùy chọn nâng cao: Đồng bộ đám mây giữa nhiều thiết bị
        </summary>
        <div style={{ display: 'grid', gap: '0.75rem', marginTop: '0.85rem' }}>
          <p style={{ margin: 0, fontSize: '0.86rem', color: 'var(--ink-secondary)' }}>
            Đăng nhập mở một thư viện riêng, không chuyển dữ liệu khách. Đăng xuất cần kết nối mạng
            và không xóa dữ liệu đã lưu của tài khoản.
          </p>
          {cloudMessage && <div className="notice-box" role="status">{cloudMessage}</div>}
          {isReadOnlyProfile() ? (
            <p className="notice-box">Không mở được bộ nhớ của tài khoản. Bạn vẫn đọc được, nhưng các thay đổi sẽ không được lưu.</p>
          ) : user ? (
            <div style={{ display: 'grid', gap: '0.6rem' }}>
              {!sync.enabled && (
                <p className="notice-box">Chưa bật đồng bộ. Nếu bật, dữ liệu đọc trong hồ sơ <strong>{user.username}</strong> sẽ được gửi và nhận giữa các thiết bị.</p>
              )}
              {sync.enabled && sync.pending > 0 && <p>{sync.pending} thay đổi đang chờ gửi.</p>}
              {sync.blocked > 0 && <p>{sync.blocked} mục chưa gửi được vì vượt giới hạn hoặc sai định dạng. Các mục này vẫn còn trên máy.</p>}
              {sync.conflicts > 0 && (
                <div className="notice-box">
                  <p>Máy chủ đã nhận một thay đổi khác cho cùng mục. {sync.conflicts} bản chỉnh sửa còn lại được giữ để bạn đối chiếu.</p>
                  <button type="button" className="btn" onClick={() => {
                    void exportSyncConflicts().then(data => downloadJson(data, 'knowledgeverse-bao-luu-xung-dot.json'))
                      .catch(() => setCloudMessage('Chưa thể xuất các bản chỉnh sửa đã giữ.'));
                  }}>Tải các bản chỉnh sửa đã giữ</button>
                </div>
              )}
              <div className="chip-row">
                <button type="button" className="btn btn-primary" disabled={cloudBusy} onClick={() => void handleSyncNow()}>
                  {sync.enabled ? 'Đồng bộ ngay' : 'Bật đồng bộ'}
                </button>
                {sync.enabled && <button type="button" className="btn" disabled={cloudBusy} onClick={() => void handlePauseSync()}>Tạm dừng đồng bộ</button>}
                <button type="button" className="btn" disabled={cloudBusy} onClick={() => void handleLogout()}>Đăng xuất</button>
              </div>
            </div>
          ) : cloudConfigured === null ? (
            <p>Đang kiểm tra kết nối…</p>
          ) : !cloudConfigured ? (
            <p className="notice-box">Không kết nối được tính năng tài khoản. Bạn vẫn có thể đọc ở hồ sơ khách.</p>
          ) : (
            <div style={{ display: 'grid', gap: '0.6rem', maxWidth: '380px' }}>
              <div className="chip-row">
                <button type="button" className="chip" aria-pressed={authMode === 'login'} onClick={() => setAuthMode('login')}>Đăng nhập</button>
                <button type="button" className="chip" aria-pressed={authMode === 'register'} onClick={() => setAuthMode('register')}>Tạo tài khoản</button>
              </div>
              <input type="text" className="input" aria-label="Tên đăng nhập" placeholder="Tên đăng nhập" value={username} onChange={(e) => setUsername(e.target.value)} />
              <input type="password" className="input" aria-label="Mật khẩu" placeholder="Mật khẩu (>= 8 ký tự)" value={password} onChange={(e) => setPassword(e.target.value)} />
              <button type="button" className="btn btn-primary" disabled={cloudBusy} onClick={() => void handleAuthSubmit()}>
                {authMode === 'login' ? 'Đăng nhập tài khoản' : 'Đăng ký tài khoản'}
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
