import { Bookmark, CheckCircle2, ExternalLink, Play } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import type { VideoRecord } from '../../domain/schemas/index.ts';

const ALLOWED_EMBED_HOSTS = new Set(['www.youtube-nocookie.com', 'www.youtube.com']);

function isSafeEmbedUrl(urlStr: string): boolean {
  try {
    const u = new URL(urlStr);
    return u.protocol === 'https:' && ALLOWED_EMBED_HOSTS.has(u.hostname);
  } catch {
    return false;
  }
}

interface PrivacyVideoPlayerProps {
  video: VideoRecord;
  watchLater?: boolean;
  watched?: boolean;
  compact?: boolean;
  editorialNote?: string;
  highlightMoments?: Array<{ time: string; label: string }>;
  onToggleWatchLater?: () => void;
  onToggleWatched?: () => void;
}

export function PrivacyVideoPlayer({
  video,
  watchLater = false,
  watched = false,
  compact = false,
  editorialNote,
  highlightMoments,
  onToggleWatchLater,
  onToggleWatched,
}: PrivacyVideoPlayerProps) {
  const [loaded, setLoaded] = useState(false);
  const [posterHidden, setPosterHidden] = useState(false);
  const canEmbed = video.availabilityStatus === 'available' && video.embedStatus === 'embeddable' && isSafeEmbedUrl(video.embedUrl);
  const durationLabel = video.durationSeconds
    ? `${Math.floor(video.durationSeconds / 60)} phút ${video.durationSeconds % 60} giây`
    : 'Chưa xác minh thời lượng';

  const captionBadge =
    video.vietnameseSubtitleKind === 'manual_vi' ||
    (video.captionAvailability === 'verified_captions' && video.vietnameseCaptionAvailable)
      ? 'Phụ đề tiếng Việt (tác giả cung cấp)'
      : video.vietnameseSubtitleKind === 'auto_vi' || video.captionAvailability === 'auto_captions'
        ? 'Phụ đề tiếng Việt tự động (ASR)'
        : video.vietnameseSubtitleKind === 'auto_translate_only' ||
            video.captionAvailability === 'auto_translated'
          ? 'Dịch tự động từ phụ đề gốc'
          : video.captionAvailability === 'none' || video.vietnameseSubtitleKind === 'none'
            ? 'Không có phụ đề tiếng Việt'
            : 'Chưa xác minh được phụ đề';

  const moments = highlightMoments && highlightMoments.length > 0 ? highlightMoments : video.verifiedTimestamps;

  return (
    <article className="surface-panel" style={{ margin: compact ? '1.5rem 0' : '0 0 1rem 0' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '0.75rem', flexWrap: 'wrap' }}>
        <div>
          <h3 style={{ margin: '0 0 0.25rem 0', fontSize: '1.05rem', fontFamily: 'var(--font-sans)' }}>
            {video.titleVi}
          </h3>
          <div style={{ fontSize: '0.84rem', color: 'var(--ink-secondary)' }}>
            {video.title} | Kênh: <strong>{video.channel}</strong>
          </div>
        </div>
        <div className="chip-row">
          <span className="badge">{video.language === 'vi' ? 'Tiếng Việt' : 'Tiếng Anh'}</span>
          <span className="badge">{durationLabel}</span>
          <span className="badge">{captionBadge}</span>
        </div>
      </div>

      <div style={{ marginTop: '0.75rem', fontSize: '0.9rem', display: 'grid', gap: '0.35rem', fontFamily: 'var(--font-sans)' }}>
        <p style={{ margin: 0 }}>
          <strong>{compact ? 'Điều đáng xem trong mạch bài:' : 'Vì sao nên xem:'}</strong> {editorialNote || video.whyWatch}
        </p>
        {!compact && video.summaryVi && (
          <p style={{ margin: 0 }}><strong>Tóm tắt tiếng Việt:</strong> {video.summaryVi}</p>
        )}
        {!compact && video.backgroundVi && (
          <p style={{ margin: 0, color: 'var(--ink-secondary)' }}>
            <strong>Kiến thức nền trước khi xem:</strong> {video.backgroundVi}
          </p>
        )}
        {!compact && (
          <p style={{ margin: 0, color: 'var(--ink-secondary)' }}>
            <strong>Mục tiêu:</strong> {video.learningObjectives.join('; ')}
          </p>
        )}
      </div>

      {moments && moments.length > 0 && (
        <div style={{ marginTop: '0.65rem', fontSize: '0.84rem', color: 'var(--ink-secondary)', fontFamily: 'var(--font-sans)' }}>
          <strong>Mốc thời gian đáng chú ý:</strong>{' '}
          {moments.map((m, i) => (
            <span key={`${m.time}-${i}`}>
              {i > 0 ? ' · ' : ''}
              <code>{m.time}</code> {m.label}
            </span>
          ))}
        </div>
      )}

      <div style={{ marginTop: '0.9rem' }}>
        {!canEmbed ? (
          <div className="notice-box notice-warning">
            <p style={{ margin: '0 0 0.5rem 0' }}>
              Video này hiện không hỗ trợ nhúng trực tiếp hoặc cần mở trực tiếp trên nền tảng gốc.
            </p>
            <a href={video.canonicalUrl} target="_blank" rel="noopener noreferrer" className="btn btn-sm">
              <ExternalLink size={15} aria-hidden="true" />
              <span>Mở video trên YouTube</span>
            </a>
          </div>
        ) : !loaded ? (
          <div className="video-poster-frame">
            {!posterHidden && (
              <img
                src={`https://i.ytimg.com/vi/${video.videoId}/hqdefault.jpg`}
                alt={`Ảnh xem trước video: ${video.titleVi}`}
                loading="lazy"
                decoding="async"
                className="video-poster-img"
                onError={() => setPosterHidden(true)}
              />
            )}
            <div className="video-poster-overlay">
              <p style={{ margin: 0, fontSize: '0.84rem', color: 'var(--ink-secondary)', fontFamily: 'var(--font-sans)' }}>
                Nhúng YouTube tăng cường quyền riêng tư (youtube-nocookie.com). Trình phát chỉ tải dữ liệu khi bạn bấm xem.
              </p>
              <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                <button type="button" className="btn btn-primary" onClick={() => setLoaded(true)}>
                  <Play size={17} aria-hidden="true" />
                  <span>Xem video ngay</span>
                </button>
                <a href={video.canonicalUrl} target="_blank" rel="noopener noreferrer" className="btn">
                  <ExternalLink size={16} aria-hidden="true" />
                  <span>Mở trên YouTube</span>
                </a>
              </div>
            </div>
          </div>
        ) : (
          <>
            <div style={{ position: 'relative', paddingBottom: '56.25%', height: 0, overflow: 'hidden', borderRadius: 'var(--radius-md)' }}>
              <iframe
                src={video.embedUrl}
                title={video.titleVi}
                allow="accelerometer; encrypted-media; gyroscope; picture-in-picture; fullscreen"
                allowFullScreen
                referrerPolicy="strict-origin-when-cross-origin"
                style={{ position: 'absolute', top: 0, left: 0, width: '100%', height: '100%', border: 0 }}
              />
            </div>
            <p style={{ margin: '0.65rem 0 0', fontSize: '0.84rem' }}>
              Video không phát?{' '}
              <a href={video.canonicalUrl} target="_blank" rel="noopener noreferrer">Mở trên YouTube</a>
            </p>
          </>
        )}
      </div>

      {!compact && (
        <div style={{ marginTop: '0.9rem', paddingTop: '0.75rem', borderTop: '1px solid var(--border-hairline)' }}>
          <div style={{ fontSize: '0.86rem', marginBottom: '0.5rem' }}>
            <strong>Ý chính đã kiểm chứng:</strong>
            <ul style={{ margin: '0.35rem 0 0 0', paddingLeft: '1.2rem' }}>
              {video.verifiedKeyTakeaways.map((pt, i) => (
                <li key={i}>{pt}</li>
              ))}
            </ul>
          </div>
          {video.glossaryVi && video.glossaryVi.length > 0 && (
            <div style={{ fontSize: '0.84rem', marginBottom: '0.5rem', color: 'var(--ink-secondary)' }}>
              <strong>Thuật ngữ quan trọng:</strong>{' '}
              {video.glossaryVi.map((g, i) => (
                <span key={g.term}>
                  {i > 0 ? '; ' : ''}
                  <code>{g.term}</code>: {g.meaningVi}
                </span>
              ))}
            </div>
          )}
          <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', marginTop: '0.5rem' }}>
            {video.relatedLessonIds && video.relatedLessonIds.map((lid) => (
              <Link key={lid} to={`/lesson/${lid}`} className="btn btn-sm">
                Đọc bài liên quan ({lid})
              </Link>
            ))}
            {video.relatedSimulationId && (
              <Link to={`/labs/${video.relatedSimulationId}`} className="btn btn-sm">
                Thử mô phỏng ({video.relatedSimulationId})
              </Link>
            )}
            {onToggleWatchLater && (
              <button type="button" className="btn btn-sm" onClick={onToggleWatchLater}>
                <Bookmark size={15} aria-hidden="true" />
                <span>{watchLater ? 'Đã lưu xem sau' : 'Lưu xem sau'}</span>
              </button>
            )}
            {onToggleWatched && (
              <button type="button" className="btn btn-sm" onClick={onToggleWatched}>
                <CheckCircle2 size={15} aria-hidden="true" />
                <span>{watched ? 'Đã xem (chưa tính thành thạo)' : 'Đánh dấu đã xem'}</span>
              </button>
            )}
          </div>
        </div>
      )}
    </article>
  );
}
