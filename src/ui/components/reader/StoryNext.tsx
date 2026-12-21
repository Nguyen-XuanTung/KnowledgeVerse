import { ArrowLeft, ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import type { NextReading } from '../../../domain/reading/nextReading.ts';
import type { AnthologyV2, CategoryV2 } from '../../../domain/schemas/index.ts';
import type { StoryV2Summary } from '../../../infrastructure/contentClient.ts';
import { CoverImage } from '../CoverImage.tsx';
import { StoryCard } from '../StoryCard.tsx';
import { formatLabelVi } from '../storyLabels.ts';

interface StoryNextProps {
  plan: NextReading<StoryV2Summary>;
  category: CategoryV2 | null;
  categoriesById: ReadonlyMap<string, CategoryV2>;
  anthology: AnthologyV2 | null;
  /** Editor's bridge from this chapter to the next one. */
  transition?: string;
}

const LEAD_LABEL = {
  quick: 'Thêm một bài đọc nhanh',
  related: 'Đọc tiếp',
} as const;

/** A finite way on: one clear next story, two alternatives, and the way back. */
export function StoryNext({ plan, category, categoriesById, anthology, transition }: StoryNextProps) {
  const { lead, more, previousChapter, chapterNumber, kind } = plan;
  const inAnthology = anthology && chapterNumber > 0;
  const chapterQuery = kind === 'chapter' && anthology ? `?anthology=${anthology.slug}` : '';

  return (
    <footer className="story-next">
      {lead && (
        <section className="full-bleed cloth story-next-lead" data-cloth data-tone={lead.categoryId} aria-labelledby="story-next-title">
          {lead.heroAsset && <CoverImage asset={lead.heroAsset} sizes="(min-width: 768px) 384px, calc(100vw - 2rem)" />}
          <div>
            <p className="cloth-soft">
              {kind === 'chapter' && anthology
                ? `Chương ${chapterNumber + 1}/${anthology.storyIds.length} của ${anthology.title}`
                : `${LEAD_LABEL[kind === 'quick' ? 'quick' : 'related']}, ${categoriesById.get(lead.categoryId)?.shortLabel ?? ''}`}
            </p>
            <h2 id="story-next-title"><Link to={`/story/${lead.slug}${chapterQuery}`}>{lead.title}</Link></h2>
            <p className="story-dek">{(kind === 'chapter' && transition) || lead.dek}</p>
            <p className="cloth-soft">
              {formatLabelVi(lead.format)}, {lead.readingMinutes} phút <ArrowRight size={18} aria-hidden="true" />
            </p>
          </div>
        </section>
      )}

      <div className="story-next-more">
        {more.length > 0 && (
          <section aria-labelledby="story-more-title">
            <h2 className="section-title" id="story-more-title">
              {kind === 'quick' ? 'Hoặc một câu hỏi khác' : 'Cùng mạch tò mò'}
            </h2>
            <div>
              {more.map((story) => (
                <StoryCard key={story.id} story={story} category={categoriesById.get(story.categoryId)} />
              ))}
            </div>
          </section>
        )}
        <nav aria-label="Đi tiếp từ bài này">
          {inAnthology && previousChapter && (
            <Link className="quiet-link" to={`/story/${previousChapter.slug}?anthology=${anthology.slug}`}>
              <ArrowLeft size={16} aria-hidden="true" /> Chương trước: {previousChapter.title}
            </Link>
          )}
          {inAnthology && <Link className="quiet-link" to={`/anthology/${anthology.slug}`}>Mục lục tuyển tập {anthology.title}</Link>}
          {category && <Link className="quiet-link" to={`/category/${category.slug}`}>Các bài khác trong {category.title}</Link>}
          {kind === 'quick' && <Link className="quiet-link" to="/explore?format=quick_read">Tất cả bài đọc nhanh</Link>}
        </nav>
      </div>
    </footer>
  );
}
