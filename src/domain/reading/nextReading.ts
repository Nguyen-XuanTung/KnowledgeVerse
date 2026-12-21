import type { AnthologyV2, StoryV2 } from '../schemas/index.ts';

export interface NextReadingCandidate {
  id: string;
  categoryId: string;
  format: StoryV2['format'];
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
  story: Pick<StoryV2, 'id' | 'categoryId' | 'format' | 'relatedStoryIds'>;
  stories: readonly T[];
  readStoryIds: ReadonlySet<string>;
  anthology?: Pick<AnthologyV2, 'storyIds'> | null;
  /** The reader arrived through the anthology, not merely at a story that belongs to one. */
  readingAnthology: boolean;
}

/**
 * What to offer when a story ends. Always finite: the next chapter, or two more short reads,
 * or a few editor-chosen related stories. Unread comes first; nothing repeats.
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

  const chosen = story.relatedStoryIds.flatMap((id) => byId.get(id) ?? []);
  const related = unreadFirst(
    chosen.length > 0 ? chosen : stories.filter((item) => item.categoryId === story.categoryId && item.id !== story.id),
  );

  if (story.format === 'quick_read' && !readingAnthology) {
    const unread = stories.filter((item) => item.format === 'quick_read' && item.id !== story.id && !readStoryIds.has(item.id));
    // Start after this story in the catalogue, so consecutive reads keep moving instead of looping.
    const start = stories.findIndex((item) => item.id === story.id);
    const upcoming = [...unread].sort((a, b) => distance(start, stories.indexOf(a), stories.length) - distance(start, stories.indexOf(b), stories.length));
    const varied = [
      ...upcoming.filter((item) => item.categoryId !== story.categoryId),
      ...upcoming.filter((item) => item.categoryId === story.categoryId),
    ];
    if (varied.length > 0) return { kind: 'quick', lead: varied[0], more: varied.slice(1, 3), ...base };
  }

  if (nextChapter && (readingAnthology || story.format !== 'quick_read')) {
    return { kind: 'chapter', lead: nextChapter, more: related.filter((item) => item !== nextChapter).slice(0, 2), ...base };
  }

  return { kind: 'related', lead: related[0], more: related.slice(1, 3), ...base };
}

function distance(from: number, to: number, length: number): number {
  return (to - from + length) % length;
}
