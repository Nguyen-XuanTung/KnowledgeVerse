import { Headphones } from 'lucide-react';
import { Link } from 'react-router-dom';
import type { CategoryV2, LessonProgress } from '../../domain/schemas/index.ts';
import type { StoryV2Summary } from '../../infrastructure/contentClient.ts';
import { CoverImage } from './CoverImage.tsx';
import { ReadingStatusBadge } from './ReadingStatusBadge.tsx';
import { formatLabelVi } from './storyLabels.ts';

interface StoryCardProps {
  story: StoryV2Summary;
  category?: CategoryV2;
  progress?: LessonProgress;
  onListen?: (storyId: string) => void;
  showDek?: boolean;
  /** Off when the heading above already names the format. */
  showFormat?: boolean;
}

/** One story in a list. The row itself opens the story. */
export function StoryCard({ story, category, progress, onListen, showDek = true, showFormat = true }: StoryCardProps) {
  return (
    <article className="story-card" data-tone={story.categoryId} data-media={Boolean(story.heroAsset)}>
      <div className="story-card-copy">
        <div className="story-meta-line">
          {category && <span className="tone-label">{category.shortLabel}</span>}
          {showFormat && <span>{formatLabelVi(story.format)}</span>}
          <span>{story.readingMinutes} phút</span>
          {story.hasSimulation && <span>Có mô phỏng</span>}
          <ReadingStatusBadge progress={progress} compact />
          {onListen && (
            <button
              type="button"
              className="listen-btn"
              onClick={() => onListen(story.id)}
              aria-label={`Nghe bài: ${story.title}`}
            >
              <Headphones size={15} aria-hidden="true" />
              <span>Nghe</span>
            </button>
          )}
        </div>
        <h3 className="story-card-title">
          <Link to={`/story/${story.slug}`}>{story.title}</Link>
        </h3>
        {showDek && <p className="story-card-dek">{story.dek}</p>}
      </div>
      {story.heroAsset && (
        <div className="story-card-thumb">
          <CoverImage asset={story.heroAsset} sizes="(min-width: 640px) 168px, 27vw" />
        </div>
      )}
    </article>
  );
}
