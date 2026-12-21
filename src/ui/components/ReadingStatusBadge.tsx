import { BookOpen, Check, RefreshCw, RotateCcw } from 'lucide-react';
import { isContentUpdatedSinceRead, resolveReadingStatus } from '../../domain/reading/readingStateEngine.ts';
import type { LessonProgress } from '../../domain/schemas/user.ts';

interface ReadingStatusBadgeProps {
  progress?: LessonProgress;
  currentRevision?: string;
  compact?: boolean;
}

/** Says something only when there is something to say: an unread story carries no label. */
export function ReadingStatusBadge({ progress, currentRevision, compact = false }: ReadingStatusBadgeProps) {
  const status = resolveReadingStatus(progress);
  const updatedSinceRead = isContentUpdatedSinceRead(progress, currentRevision);
  const pct = Math.round((progress?.scrollRatio ?? 0) * 100);
  if (status === 'unread' && !progress?.readAgain && !updatedSinceRead) return null;

  return (
    <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.2rem 0.8rem', flexWrap: 'wrap' }}>
      {status === 'read' && (
        <span className="status-mark">
          <Check size={14} aria-hidden="true" />
          <span>Đã đọc</span>
        </span>
      )}
      {status === 'in_progress' && (
        <span className="status-mark">
          {!compact && <BookOpen size={14} aria-hidden="true" />}
          <span>Đang đọc{pct > 0 ? ` (${pct}%)` : ''}</span>
        </span>
      )}
      {progress?.readAgain && (
        <span className="status-mark">
          <RotateCcw size={13} aria-hidden="true" />
          <span>Đọc lại</span>
        </span>
      )}
      {updatedSinceRead && (
        <span className="status-mark">
          <RefreshCw size={13} aria-hidden="true" />
          <span>Bài đã cập nhật</span>
        </span>
      )}
    </span>
  );
}
