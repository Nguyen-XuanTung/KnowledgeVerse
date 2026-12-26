import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { planNextReading, type NextReadingCandidate } from '../../src/domain/reading/nextReading.ts';
import { shelveCategories, shelveStories } from '../../src/ui/components/categoryGroups.ts';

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

  it('keeps quick reads finite, unread and free of repeats, closest first', () => {
    const plan = planNextReading({ story: read('q1'), stories, readStoryIds: none, anthology: { storyIds: ['q1', 's2'] }, readingAnthology: false });
    expect(plan.kind).toBe('quick');
    expect([plan.lead, ...plan.more].map((story) => story?.id)).toEqual(['q2', 'q3', 'q4']);
  });

  it('continues a quick read with the same category, ranked by shared topics, before going elsewhere', () => {
    const vn = (id: string, topics: string[]): NextReadingCandidate => ({ id, categoryId: 'vn', format: 'quick_read', topics });
    const shelf = [
      vn('vn-wind', ['khí hậu', 'gió']), item('manhole', 'x', 'quick_read'), item('rain', 'y', 'quick_read'),
      vn('vn-basalt', ['địa chất', 'núi lửa']), item('bull', 'z', 'quick_read'), vn('vn-rail', ['kỹ thuật']), vn('vn-volcano', ['núi lửa', 'đảo']),
    ];
    const story = { id: 'vn-basalt', categoryId: 'vn' as never, format: 'quick_read' as const, relatedStoryIds: [] as string[], topics: ['địa chất', 'núi lửa'] };
    const plan = planNextReading({ story, stories: shelf, readStoryIds: new Set(['vn-rail']), anthology: null, readingAnthology: false });
    expect([plan.lead, ...plan.more].map((entry) => entry?.id)).toEqual(['vn-volcano', 'vn-wind', 'bull']);

    const caveStory: NextReadingCandidate = { id: 'vn-cave', categoryId: 'vn', format: 'story', topics: ['hang động'] };
    const allShortRead = new Set(['vn-wind', 'vn-rail', 'vn-volcano']);
    const after = planNextReading({ story, stories: [...shelf, caveStory], readStoryIds: allShortRead, anthology: null, readingAnthology: false });
    expect(after).toMatchObject({ kind: 'related', lead: { id: 'vn-cave' } });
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

  it('puts a themed category on its shelves in the editor\'s order and never drops a story', () => {
    const themes = [
      { id: 'thien-nhien', title: 'Thiên nhiên', storyIds: ['b', 'a', 'gone'] },
      { id: 'trong', title: 'Trống', storyIds: ['gone'] },
      { id: 'lich-su', title: 'Lịch sử', storyIds: ['c'] },
    ];
    const shelves = shelveStories(themes, [{ id: 'a' }, { id: 'b' }, { id: 'c' }, { id: 'new' }]);
    expect(shelves.map((shelf) => [shelf.id, shelf.stories.map((story) => story.id)])).toEqual([
      ['thien-nhien', ['b', 'a']], ['lich-su', ['c']], ['cac-bai-khac', ['new']],
    ]);
  });

  it('still shows a category nobody has assigned to a shelf', () => {
    const groups = shelveCategories([{ id: 'chuyen-muc-moi' } as never]);
    expect(groups.flatMap((group) => group.categories)).toHaveLength(1);
  });
});
