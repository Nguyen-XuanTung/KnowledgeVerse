import type { AnthologyV2, StoryV2 } from '../schemas/index.ts';

export interface NextReadingCandidate {
  id: string;
  categoryId: string;
  format: StoryV2['format'];
  /** Optional: used to rank stories of the same category by shared topics and tags. */
  topics?: readonly string[];
  searchTags?: readonly string[];
}

export interface NextReading<T> {
  kind: 'chapter' | 'quick' | 'related';
  lead?: T;
  more: T[];
  previousChapter?: T;
  /** Position in the anthology, counted from 1. Zero outside an anthology. */
  chapterNumber: number;
}

interface NextReadingInput<T> {
  story: Pick<StoryV2, 'id' | 'categoryId' | 'format' | 'relatedStoryIds'> & { topics?: readonly string[]; searchTags?: readonly string[] };
  stories: readonly T[];
  readStoryIds: ReadonlySet<string>;
  anthology?: Pick<AnthologyV2, 'storyIds'> | null;
  /** The reader arrived through the anthology, not merely at a story that belongs to one. */
  readingAnthology: boolean;
}

/**
 * What to offer when a story ends. Always finite: the next chapter, or two more short reads,
 * or a few related stories. Relevance comes first (the editor's picks, then the same category
 * ranked by shared topics), unread before read, and nothing repeats.
 */
export function planNextReading<T extends NextReadingCandidate>(input: NextReadingInput<T>): NextReading<T> {
  const { story, stories, readStoryIds, anthology, readingAnthology } = input;
  const byId = new Map(stories.map((item) => [item.id, item]));
  const unreadFirst = (items: T[]) => [
    ...items.filter((item) => !readStoryIds.has(item.id)),
    ...items.filter((item) => readStoryIds.has(item.id)),
  ];

  const position = anthology?.storyIds.indexOf(story.id) ?? -1;
  const chapter = (index: number) => {
    const id = position < 0 ? undefined : anthology?.storyIds[index];
    return id ? byId.get(id) : undefined;
  };
  const nextChapter = chapter(position + 1);
  const base = { previousChapter: position > 0 ? chapter(position - 1) : undefined, chapterNumber: position + 1 };

  const start = stories.findIndex((item) => item.id === story.id);
  const byDistance = (a: T, b: T) => distance(start, stories.indexOf(a), stories.length) - distance(start, stories.indexOf(b), stories.length);
  const ownTerms = termsOf(story);
  const overlap = (item: T) => {
    let shared = 0;
    for (const term of termsOf(item)) if (ownTerms.has(term)) shared += 1;
    return shared;
  };

  const chosen = story.relatedStoryIds.flatMap((id) => byId.get(id) ?? []).filter((item) => item.id !== story.id);
  const sameCategory = stories
    .filter((item) => item.categoryId === story.categoryId && item.id !== story.id && !chosen.includes(item))
    .sort((a, b) => overlap(b) - overlap(a) || byDistance(a, b));
  const related = unreadFirst(chosen.length > 0 ? chosen : sameCategory);

  if (story.format === 'quick_read' && !readingAnthology) {
    const isUnreadQuick = (item: T) => item.format === 'quick_read' && item.id !== story.id && !readStoryIds.has(item.id);
    const close = [...chosen, ...sameCategory].filter(isUnreadQuick);
    // Fall back to quick reads elsewhere, starting after this story so consecutive reads keep moving.
    const elsewhere = stories.filter((item) => isUnreadQuick(item) && item.categoryId !== story.categoryId && !close.includes(item)).sort(byDistance);
    if (close.length > 0) {
      const offer = [...close, ...elsewhere];
      return { kind: 'quick', lead: offer[0], more: offer.slice(1, 3), ...base };
    }
    // No short read left on this subject: an unread story on it beats a short read on another.
    const unreadRelated = related[0] && !readStoryIds.has(related[0].id);
    if (!unreadRelated && elsewhere.length > 0) return { kind: 'quick', lead: elsewhere[0], more: elsewhere.slice(1, 3), ...base };
  }

  if (nextChapter && (readingAnthology || story.format !== 'quick_read')) {
    return { kind: 'chapter', lead: nextChapter, more: related.filter((item) => item !== nextChapter).slice(0, 2), ...base };
  }

  return { kind: 'related', lead: related[0], more: related.slice(1, 3), ...base };
}

function termsOf(item: { topics?: readonly string[]; searchTags?: readonly string[] }): Set<string> {
  return new Set([...(item.topics ?? []), ...(item.searchTags ?? [])].map((term) => term.trim().toLowerCase()).filter(Boolean));
}

function distance(from: number, to: number, length: number): number {
  return (to - from + length) % length;
}
