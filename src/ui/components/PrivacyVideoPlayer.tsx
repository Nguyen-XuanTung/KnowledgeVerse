import { Bookmark, CheckCircle2, ExternalLink, Play } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import type { VideoRecord } from '../../domain/schemas/index.ts';
import { RelatedReading } from './RelatedReading.tsx';
import './video-note.css';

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

  const facts = [
    `Kênh ${video.channel}`,
    video.language === 'vi' ? 'Tiếng Việt' : 'Tiếng Anh',
    durationLabel,
    captionBadge,
  ];

  return (
    <article className="surface-panel video-note" data-compact={compact || undefined}>
      <header>
        <h3>{video.titleVi}</h3>
        <p className="video-note-facts">{facts.map((fact) => <span key={fact}>{fact}</span>)}</p>
      </header>

      <div className="video-note-screen">
        {!canEmbed ? (
          <div className="notice-box notice-warning">
            <p>Video này hiện không hỗ trợ nhúng trực tiếp hoặc cần mở trực tiếp trên nền tảng gốc.</p>
            <a href={video.canonicalUrl} target="_blank" rel="noopener noreferrer" className="btn btn-sm">
              <ExternalLink size={15} aria-hidden="true" />
              <span>Mở video trên YouTube</span>
            </a>
          </div>
        ) : !loaded ? (
          <div className="video-poster-frame">
            {posterHidden ? (
              // Keeps the 16:9 space of a thumbnail that failed, so the buttons below do not jump while being tapped.
              <div className="video-poster-fallback" aria-hidden="true" />
            ) : (
              <img
                src={`https://i.ytimg.com/vi/${video.videoId}/hqdefault.jpg`}
                alt={`Ảnh xem trước video: ${video.titleVi}`}
                width={480}
                height={270}
                loading="lazy"
                decoding="async"
                onError={() => setPosterHidden(true)}
              />
            )}
            <div className="video-note-actions">
              <button type="button" className="btn btn-primary" onClick={() => setLoaded(true)}>
                <Play size={17} aria-hidden="true" />
                <span>Xem video ngay</span>
              </button>
              <a href={video.canonicalUrl} target="_blank" rel="noopener noreferrer" className="btn">
                <ExternalLink size={16} aria-hidden="true" />
                <span>Mở trên YouTube</span>
              </a>
            </div>
            <p className="video-note-privacy">YouTube chỉ tải dữ liệu khi bạn bấm xem, qua youtube-nocookie.com.</p>
          </div>
        ) : (
          <>
            <iframe
              src={video.embedUrl}
              title={video.titleVi}
              allow="accelerometer; encrypted-media; gyroscope; picture-in-picture; fullscreen"
              allowFullScreen
              referrerPolicy="strict-origin-when-cross-origin"
            />
            <p className="video-note-privacy">
              Video không phát?{' '}
              <a href={video.canonicalUrl} target="_blank" rel="noopener noreferrer">Mở trên YouTube</a>
            </p>
          </>
        )}
      </div>

      <div className="video-note-text">
        <p><strong>{compact ? 'Điều đáng xem trong mạch bài:' : 'Vì sao nên xem:'}</strong> {editorialNote || video.whyWatch}</p>
        {!compact && video.summaryVi && <p><strong>Tóm tắt:</strong> {video.summaryVi}</p>}

        {moments && moments.length > 0 && (
          <div>
            <strong>Mốc đáng chú ý</strong>
            <ul className="video-note-moments">
              {moments.map((moment, i) => (
                <li key={`${moment.time}-${i}`}><code>{moment.time}</code> {moment.label}</li>
              ))}
            </ul>
          </div>
        )}

        {!compact && (
          <>
            <details>
              <summary>Kiến thức nền, ý chính và thuật ngữ</summary>
              {video.backgroundVi && <p><strong>Nên biết trước:</strong> {video.backgroundVi}</p>}
              <p><strong>Mục tiêu:</strong> {video.learningObjectives.join('; ')}</p>
              <strong>Ý chính đã kiểm chứng</strong>
              <ul>{video.verifiedKeyTakeaways.map((point, i) => <li key={i}>{point}</li>)}</ul>
              {video.glossaryVi && video.glossaryVi.length > 0 && (
                <dl>
                  {video.glossaryVi.map((entry) => (
                    <div key={entry.term}><dt>{entry.term}</dt><dd>{entry.meaningVi}</dd></div>
                  ))}
                </dl>
              )}
              <p>Tên gốc: {video.title}</p>
            </details>
            <div className="video-note-actions">
              {onToggleWatchLater && (
                <button type="button" className="btn btn-sm" aria-pressed={watchLater} onClick={onToggleWatchLater}>
                  <Bookmark size={15} fill={watchLater ? 'currentColor' : 'none'} aria-hidden="true" />
                  <span>{watchLater ? 'Đã lưu xem sau' : 'Lưu xem sau'}</span>
                </button>
              )}
              {onToggleWatched && (
                <button type="button" className="btn btn-sm" aria-pressed={watched} onClick={onToggleWatched}>
                  <CheckCircle2 size={15} aria-hidden="true" />
                  <span>{watched ? 'Đã xem (chưa tính thành thạo)' : 'Đánh dấu đã xem'}</span>
                </button>
              )}
              {video.relatedSimulationId && (
                <Link to={`/labs/${video.relatedSimulationId}`} className="btn btn-sm">Thử mô phỏng</Link>
              )}
            </div>
            <RelatedReading ids={video.relatedLessonIds ?? []} />
          </>
        )}
      </div>
    </article>
  );
}
