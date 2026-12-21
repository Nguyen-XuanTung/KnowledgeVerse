import { useMemo, useState } from 'react';
import { contentClient } from '../../infrastructure/contentClient.ts';
import { kvDb, type VideoStateEntry } from '../../infrastructure/db.ts';
import { PagePending } from '../components/PageState.tsx';
import { PrivacyVideoPlayer } from '../components/PrivacyVideoPlayer.tsx';
import { useIndex } from '../utils/useIndex.ts';
import { usePageTitle } from '../utils/usePageTitle.ts';
import styles from './archive.module.css';

const TITLE = 'Thư viện video giáo dục';
const PAGE_STEP = 12;

const loadVideos = async () => {
  const [registries, taxonomy, saved] = await Promise.all([
    contentClient.getRegistries(),
    contentClient.getTaxonomy(),
    // The list stands without a local viewing history.
    kvDb.videoStates.toArray().catch(() => [] as VideoStateEntry[]),
  ]);
  return { videos: registries.videos, domains: taxonomy.domains, saved };
};

export function VideoExplorerPage() {
  const { data, failed, retry } = useIndex(loadVideos);
  const [changed, setChanged] = useState<Record<string, VideoStateEntry>>({});
  const [domainFilter, setDomainFilter] = useState('all');
  const [langFilter, setLangFilter] = useState<'all' | 'vi' | 'en'>('all');
  const [onlyViCaps, setOnlyViCaps] = useState(false);
  const [tabFilter, setTabFilter] = useState<'all' | 'saved' | 'watched'>('all');
  const [visible, setVisible] = useState(PAGE_STEP);
  usePageTitle(TITLE);

  const states = useMemo<Record<string, VideoStateEntry>>(
    () => ({ ...Object.fromEntries((data?.saved ?? []).map((entry) => [entry.videoId, entry])), ...changed }),
    [data, changed],
  );

  const filtered = useMemo(() => {
    return (data?.videos ?? []).filter((v) => {
      if (domainFilter !== 'all' && v.domainId !== domainFilter) return false;
      if (langFilter !== 'all' && v.language !== langFilter) return false;
      if (onlyViCaps && !v.vietnameseCaptionAvailable) return false;
      const st = states[v.videoId];
      if (tabFilter === 'saved' && !st?.watchLater) return false;
      if (tabFilter === 'watched' && !st?.watched) return false;
      return true;
    });
  }, [data, domainFilter, langFilter, onlyViCaps, tabFilter, states]);

  const toggleState = async (videoId: string, field: 'watchLater' | 'watched') => {
    const prev = states[videoId] ?? { videoId, watchLater: false, watched: false, updatedAt: '' };
    const next: VideoStateEntry = {
      ...prev,
      [field]: !prev[field],
      updatedAt: new Date().toISOString(),
    };
    await kvDb.videoStates.put(next);
    setChanged((s) => ({ ...s, [videoId]: next }));
  };

  if (!data) return <PagePending title={TITLE} failed={failed} onRetry={retry} />;
  const { videos, domains } = data;
  const narrow = (apply: () => void) => {
    apply();
    setVisible(PAGE_STEP);
  };

  return (
    <div className={styles.page}>
      <header className="page-header" style={{ marginBottom: 0 }}>
        <h1 className="page-title">{TITLE}</h1>
        <p className="page-subtitle">
          Video từ các kênh khoa học và giáo dục đáng tin cậy đã kiểm tra khả năng truy cập, kèm tóm tắt nội dung bằng tiếng Việt.
        </p>

        <div className={styles.tools}>
          <select className="input" aria-label="Lọc theo lĩnh vực" value={domainFilter} onChange={(event) => narrow(() => setDomainFilter(event.target.value))}>
            <option value="all">Tất cả lĩnh vực</option>
            {domains.map((domain) => <option key={domain.id} value={domain.id}>{domain.title}</option>)}
          </select>
          <select className="input" aria-label="Lọc theo ngôn ngữ" value={langFilter} onChange={(event) => narrow(() => setLangFilter(event.target.value as typeof langFilter))}>
            <option value="all">Mọi ngôn ngữ</option>
            <option value="vi">Tiếng Việt</option>
            <option value="en">Tiếng Anh</option>
          </select>
        </div>
        <div className="chip-row">
          <button type="button" className="chip" aria-pressed={tabFilter === 'all'} onClick={() => narrow(() => setTabFilter('all'))}>Tất cả ({videos.length})</button>
          <button type="button" className="chip" aria-pressed={tabFilter === 'saved'} onClick={() => narrow(() => setTabFilter('saved'))}>Đã lưu xem sau</button>
          <button type="button" className="chip" aria-pressed={tabFilter === 'watched'} onClick={() => narrow(() => setTabFilter('watched'))}>Đã xem</button>
          <button type="button" className="chip" aria-pressed={onlyViCaps} onClick={() => narrow(() => setOnlyViCaps((on) => !on))}>Có phụ đề tiếng Việt</button>
        </div>
      </header>

      <h2 className="sr-only">Danh sách video</h2>
      {filtered.length === 0 && <p role="status">Không có video nào khớp bộ lọc hiện tại.</p>}
      {filtered.slice(0, visible).map((video) => (
        <PrivacyVideoPlayer
          key={video.videoId}
          video={video}
          watchLater={Boolean(states[video.videoId]?.watchLater)}
          watched={Boolean(states[video.videoId]?.watched)}
          onToggleWatchLater={() => void toggleState(video.videoId, 'watchLater')}
          onToggleWatched={() => void toggleState(video.videoId, 'watched')}
        />
      ))}
      {filtered.length > visible && (
        <button type="button" className={`btn ${styles.more}`} onClick={() => setVisible((count) => count + PAGE_STEP)}>
          Xem thêm video (còn {filtered.length - visible})
        </button>
      )}
    </div>
  );
}
