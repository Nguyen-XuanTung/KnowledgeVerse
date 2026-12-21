import { ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import type { AnthologyV2, AssetRecord, CategoryV2, LessonProgress, StoryV2 } from '../../../domain/schemas/index.ts';
import { FigureLightbox } from '../FigureLightbox.tsx';
import { ReadingStatusBadge } from '../ReadingStatusBadge.tsx';
import { formatLabelVi } from '../storyLabels.ts';

interface StoryCoverProps {
  story: StoryV2;
  category: CategoryV2 | null;
  anthology: AnthologyV2 | null;
  chapterNumber: number;
  /** The reader came through the anthology, so the trail leads back to it. */
  readingAnthology: boolean;
  heroAsset?: AssetRecord;
  progress?: LessonProgress;
  resumeAt?: number;
  onResume: () => void;
}

export function StoryCover({ story, category, anthology, chapterNumber, readingAnthology, heroAsset, progress, resumeAt, onResume }: StoryCoverProps) {
  const chapter = anthology && chapterNumber > 0 ? `Chương ${chapterNumber}/${anthology.storyIds.length}` : undefined;
  return (
    <header className="full-bleed cloth story-cover" data-cloth data-long-title={story.title.length > 58}>
      <div className="story-cover-copy">
        {readingAnthology && anthology && chapter ? (
          <nav className="crumbs" aria-label="Vị trí">
            <Link to="/anthologies">Tuyển tập</Link>
            <Link to={`/anthology/${anthology.slug}`}>{anthology.title}</Link>
            <span aria-current="page">{chapter}</span>
          </nav>
        ) : (
          <nav className="crumbs" aria-label="Vị trí">
            <Link to="/explore">Khám phá</Link>
            {category && <Link to={`/category/${category.slug}`}>{category.title}</Link>}
          </nav>
        )}

        <h1 className="story-hero-title">{story.title}</h1>
        <p className="story-dek">{story.dek}</p>

        <div className="story-meta-line cloth-soft">
          <span>{formatLabelVi(story.format)}</span>
          <span>{story.readingMinutes} phút đọc</span>
          {readingAnthology && category && <Link to={`/category/${category.slug}`}>{category.title}</Link>}
          {!readingAnthology && anthology && chapter && (
            <span>{chapter} của tuyển tập <Link to={`/anthology/${anthology.slug}`}>{anthology.title}</Link></span>
          )}
          {!resumeAt && <ReadingStatusBadge progress={progress} currentRevision={story.version} compact />}
        </div>
        {resumeAt ? (
          <button type="button" className="btn btn-primary" onClick={onResume}>
            Đọc tiếp từ {Math.round(resumeAt * 100)}%
            <ArrowRight size={17} aria-hidden="true" />
          </button>
        ) : null}
      </div>
      {heroAsset && <FigureLightbox asset={heroAsset} responsive />}
    </header>
  );
}
