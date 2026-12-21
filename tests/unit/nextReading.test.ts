import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { planNextReading, type NextReadingCandidate } from '../../src/domain/reading/nextReading.ts';
import { shelveCategories } from '../../src/ui/components/categoryGroups.ts';

const item = (id: string, categoryId: string, format: NextReadingCandidate['format'] = 'story'): NextReadingCandidate => ({ id, categoryId, format });
const stories = [
  item('q1', 'a', 'quick_read'), item('s1', 'a'), item('q2', 'a', 'quick_read'), item('s2', 'b'),
  item('q3', 'b', 'quick_read'), item('s3', 'c'), item('q4', 'c', 'quick_read'),
];
const none = new Set<string>();
const read = (id: string) => ({ ...stories.find((story) => story.id === id)!, categoryId: 'a' as never, relatedStoryIds: ['s2', 's3'] });

describe('what comes after a story', () => {
  it('follows the anthology and remembers the chapter before', () => {
    const plan = planNextReading({ story: read('s1'), stories, readStoryIds: none, anthology: { storyIds: ['q1', 's1', 's2'] }, readingAnthology: true });
    expect(plan).toMatchObject({ kind: 'chapter', lead: { id: 's2' }, previousChapter: { id: 'q1' }, chapterNumber: 2 });
    expect(plan.more.map((story) => story.id)).toEqual(['s3']);
  });

  it('turns to related stories after the last chapter, unread first', () => {
    const plan = planNextReading({ story: read('s1'), stories, readStoryIds: new Set(['s2']), anthology: { storyIds: ['s1'] }, readingAnthology: true });
    expect(plan).toMatchObject({ kind: 'related', lead: { id: 's3' } });
    expect(plan.more.map((story) => story.id)).toEqual(['s2']);
  });

  it('keeps quick reads finite, unread, varied and free of repeats', () => {
    const plan = planNextReading({ story: read('q1'), stories, readStoryIds: none, anthology: { storyIds: ['q1', 's2'] }, readingAnthology: false });
    expect(plan.kind).toBe('quick');
    expect([plan.lead, ...plan.more].map((story) => story?.id)).toEqual(['q3', 'q4', 'q2']);
  });

  it('stops offering quick reads once every one has been read', () => {
    const plan = planNextReading({ story: read('q1'), stories, readStoryIds: new Set(['q2', 'q3', 'q4']), anthology: null, readingAnthology: false });
    expect(plan).toMatchObject({ kind: 'related', lead: { id: 's2' } });
  });

  it('continues an anthology that happens to open with a quick read', () => {
    const plan = planNextReading({ story: read('q1'), stories, readStoryIds: none, anthology: { storyIds: ['q1', 's2'] }, readingAnthology: true });
    expect(plan).toMatchObject({ kind: 'chapter', lead: { id: 's2' } });
  });
});

describe('category shelves', () => {
  it('places every published category exactly once', () => {
    const { categories } = JSON.parse(readFileSync('public/content/v2/index.json', 'utf8')) as { categories: Parameters<typeof shelveCategories>[0] };
    const placed = shelveCategories(categories).flatMap((group) => group.categories.map((category) => category.id));
    expect(placed).toHaveLength(categories.length);
    expect(new Set(placed)).toEqual(new Set(categories.map((category) => category.id)));
  });

  it('still shows a category nobody has assigned to a shelf', () => {
    const groups = shelveCategories([{ id: 'chuyen-muc-moi' } as never]);
    expect(groups.flatMap((group) => group.categories)).toHaveLength(1);
  });
});
