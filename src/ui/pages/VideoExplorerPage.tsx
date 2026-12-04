import { useEffect, useMemo, useState } from 'react';
import type { Domain, VideoRecord } from '../../domain/schemas/index.ts';
import { contentClient } from '../../infrastructure/contentClient.ts';
import { kvDb, type VideoStateEntry } from '../../infrastructure/db.ts';
import { PrivacyVideoPlayer } from '../components/PrivacyVideoPlayer.tsx';

export function VideoExplorerPage() {
  const [videos, setVideos] = useState<VideoRecord[]>([]);
  const [domains, setDomains] = useState<Domain[]>([]);
  const [states, setStates] = useState<Record<string, VideoStateEntry>>({});
  const [domainFilter, setDomainFilter] = useState('all');
  const [langFilter, setLangFilter] = useState<'all' | 'vi' | 'en'>('all');
  const [onlyViCaps, setOnlyViCaps] = useState(false);
  const [tabFilter, setTabFilter] = useState<'all' | 'saved' | 'watched'>('all');

  useEffect(() => {
    Promise.all([contentClient.getRegistries(), contentClient.getTaxonomy(), kvDb.videoStates.toArray()]).then(
      ([reg, tax, vs]) => {
        setVideos(reg.videos);
        setDomains(tax.domains);
        const map: Record<string, VideoStateEntry> = {};
        for (const item of vs) map[item.videoId] = item;
        setStates(map);
      },
    );
  }, []);

  const filtered = useMemo(() => {
    return videos.filter((v) => {
      if (domainFilter !== 'all' && v.domainId !== domainFilter) return false;
      if (langFilter !== 'all' && v.language !== langFilter) return false;
      if (onlyViCaps && !v.vietnameseCaptionAvailable) return false;
      const st = states[v.videoId];
      if (tabFilter === 'saved' && !st?.watchLater) return false;
      if (tabFilter === 'watched' && !st?.watched) return false;
      return true;
    });
  }, [videos, domainFilter, langFilter, onlyViCaps, tabFilter, states]);

  const toggleState = async (videoId: string, field: 'watchLater' | 'watched') => {
    const prev = states[videoId] ?? { videoId, watchLater: false, watched: false, updatedAt: '' };
    const next: VideoStateEntry = {
      ...prev,
      [field]: !prev[field],
      updatedAt: new Date().toISOString(),
    };
    await kvDb.videoStates.put(next);
    setStates((s) => ({ ...s, [videoId]: next }));
  };

  return (
    <div style={{ display: 'grid', gap: '1.25rem' }}>
      <header className="page-header" style={{ marginBottom: 0 }}>
        <h1 className="page-title">Thư viện video giáo dục</h1>
        <p className="page-subtitle">
          Video từ các kênh khoa học và giáo dục đáng tin cậy đã kiểm tra khả năng truy cập, kèm tóm tắt nội dung bằng tiếng Việt.
        </p>

        <div className="surface-panel" style={{ marginTop: '1rem', display: 'grid', gap: '0.75rem' }}>
          <div style={{ display: 'flex', gap: '0.6rem', flexWrap: 'wrap' }}>
            <select
              className="input"
              aria-label="Lọc theo lĩnh vực"
              value={domainFilter}
              onChange={(e) => setDomainFilter(e.target.value)}
              style={{ flex: '1 1 200px' }}
            >
              <option value="all">Tất cả lĩnh vực</option>
              {domains.map((d) => (
                <option key={d.id} value={d.id}>{d.title}</option>
              ))}
            </select>

            <select
              className="input"
              aria-label="Lọc theo ngôn ngữ"
              value={langFilter}
              onChange={(e) => setLangFilter(e.target.value as 'all' | 'vi' | 'en')}
              style={{ flex: '0 1 180px' }}
            >
              <option value="all">Mọi ngôn ngữ</option>
              <option value="vi">Tiếng Việt</option>
              <option value="en">Tiếng Anh</option>
            </select>
          </div>

          <div className="chip-row">
            <button type="button" className="chip" aria-pressed={tabFilter === 'all'} onClick={() => setTabFilter('all')}>Tất cả ({videos.length})</button>
            <button type="button" className="chip" aria-pressed={tabFilter === 'saved'} onClick={() => setTabFilter('saved')}>Đã lưu xem sau</button>
            <button type="button" className="chip" aria-pressed={tabFilter === 'watched'} onClick={() => setTabFilter('watched')}>Đã xem</button>
            <button type="button" className="chip" aria-pressed={onlyViCaps} onClick={() => setOnlyViCaps((x) => !x)}>Có phụ đề tiếng Việt</button>
          </div>
        </div>
      </header>

      {filtered.length === 0 ? (
        <div className="surface-panel">Không có video nào khớp bộ lọc hiện tại.</div>
      ) : (
        filtered.map((v) => (
          <PrivacyVideoPlayer
            key={v.videoId}
            video={v}
            watchLater={Boolean(states[v.videoId]?.watchLater)}
            watched={Boolean(states[v.videoId]?.watched)}
            onToggleWatchLater={() => void toggleState(v.videoId, 'watchLater')}
            onToggleWatched={() => void toggleState(v.videoId, 'watched')}
          />
        ))
      )}
    </div>
  );
}
