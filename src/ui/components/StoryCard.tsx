import { Clock, Headphones } from 'lucide-react';
import { Link } from 'react-router-dom';
import type { CategoryV2, LessonProgress } from '../../domain/schemas/index.ts';
import type { StoryV2Summary } from '../../infrastructure/contentClient.ts';
import { ReadingStatusBadge } from './ReadingStatusBadge.tsx';
import { formatLabelVi } from './storyLabels.ts';

interface StoryCardProps {
  story: StoryV2Summary;
  category?: CategoryV2;
  progress?: LessonProgress;
  onListen?: (storyId: string) => void;
  showCategoryBadge?: boolean;
}

export function StoryCard({ story, category, progress, onListen, showCategoryBadge = true }: StoryCardProps) {
  const mediaParts: string[] = [];
  if ((story.figureCount ?? 0) > 0) mediaParts.push(`${story.figureCount} hình`);
  if ((story.videoCount ?? 0) > 0) mediaParts.push(`${story.videoCount} video`);
  if (story.hasSimulation) mediaParts.push('Mô phỏng');

  return (
    <article
      className="story-card"
      style={category ? { borderTop: `3px solid ${category.accentColor}` } : undefined}
    >
      <div style={{ display: 'grid', gap: '0.55rem' }}>
        {story.heroAsset && (
          <div className="story-card-cover-wrap">
            <img
              src={story.heroAsset.localPath}
              alt={story.heroAsset.altVi}
              width={story.heroAsset.width}
              height={story.heroAsset.height}
              loading="lazy"
              decoding="async"
              className="story-card-cover"
            />
          </div>
        )}

        <div className="story-meta-line">
          {showCategoryBadge && category && (
            <span className="badge" style={{ color: 'var(--ink-primary)', gap: '6px' }}>
              <span aria-hidden="true" style={{ width: '8px', height: '8px', borderRadius: '999px', background: category.accentColor, flexShrink: 0 }} />
              <span>{category.shortLabel}</span>
            </span>
          )}
          <span className="badge">{formatLabelVi(story.format)}</span>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
            <Clock size={13} aria-hidden="true" />
            <span>{story.readingMinutes} phút đọc</span>
          </span>
          {mediaParts.length > 0 && (
            <span style={{ color: 'var(--ink-muted)' }}>{mediaParts.join(' · ')}</span>
          )}
        </div>

        <h3 className="story-card-title">
          <Link to={`/story/${story.slug}`} style={{ textDecoration: 'none', color: 'inherit' }}>
            {story.title}
          </Link>
        </h3>

        <p className="story-card-dek">{story.dek}</p>
      </div>

      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.5rem', flexWrap: 'wrap', paddingTop: '0.35rem' }}>
        <ReadingStatusBadge progress={progress} compact />
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
          {onListen && (
            <button
              type="button"
              className="btn btn-sm btn-ghost"
              onClick={() => onListen(story.id)}
              aria-label={`Nghe bài: ${story.title}`}
            >
              <Headphones size={15} aria-hidden="true" />
              <span>Nghe</span>
            </button>
          )}
          <Link to={`/story/${story.slug}`} className="btn btn-sm">
            Đọc câu chuyện
          </Link>
        </div>
      </div>
    </article>
  );
}
