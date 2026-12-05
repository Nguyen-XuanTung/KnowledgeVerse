import { BookOpen, CheckCircle2, RotateCcw, Sparkles } from 'lucide-react';
import { isContentUpdatedSinceRead, resolveReadingStatus } from '../../domain/reading/readingStateEngine.ts';
import type { LessonProgress } from '../../domain/schemas/user.ts';

interface ReadingStatusBadgeProps {
  progress?: LessonProgress;
  currentRevision?: string;
  compact?: boolean;
}

export function ReadingStatusBadge({ progress, currentRevision, compact = false }: ReadingStatusBadgeProps) {
  const status = resolveReadingStatus(progress);
  const updatedSinceRead = isContentUpdatedSinceRead(progress, currentRevision);
  const pct = Math.round((progress?.scrollRatio ?? 0) * 100);

  return (
    <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
      {status === 'read' ? (
        <span className="badge badge-success" style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
          <CheckCircle2 size={12} aria-hidden="true" />
          <span>Đã đọc</span>
        </span>
      ) : status === 'in_progress' ? (
        <span className="badge badge-info" style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
          <BookOpen size={12} aria-hidden="true" />
          <span>Đang đọc{pct > 0 ? ` (${pct}%)` : ''}</span>
          {!compact && (
            <span
              aria-hidden="true"
              style={{
                width: '36px',
                height: '5px',
                borderRadius: '99px',
                background: 'var(--border-strong)',
                overflow: 'hidden',
                display: 'inline-block',
              }}
            >
              <span
                style={{
                  display: 'block',
                  height: '100%',
                  width: `${Math.max(8, pct)}%`,
                  background: 'var(--accent-primary)',
                }}
              />
            </span>
          )}
        </span>
      ) : (
        <span className="badge" style={{ fontWeight: 400 }}>
          Chưa đọc
        </span>
      )}

      {progress?.readAgain && (
        <span className="badge" style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
          <RotateCcw size={11} aria-hidden="true" />
          <span>Đọc lại</span>
        </span>
      )}

      {updatedSinceRead && (
        <span className="badge" style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
          <Sparkles size={11} aria-hidden="true" />
          <span>Bài đã cập nhật</span>
        </span>
      )}
    </span>
  );
}
