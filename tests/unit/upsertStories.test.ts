import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { upsertStories } from '../../scripts/upsert-stories.ts';
import type { StoryV2 } from '../../src/domain/schemas/storyV2.ts';

const tempDirs: string[] = [];

function makeStoriesDir(existing: Record<string, unknown[]>): string {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'kv-upsert-'));
  tempDirs.push(dir);
  for (const [name, stories] of Object.entries(existing)) {
    fs.writeFileSync(path.join(dir, name), `${JSON.stringify(stories, null, 2)}\n`, 'utf8');
  }
  return dir;
}

function snapshot(dir: string): Record<string, string> {
  return Object.fromEntries(fs.readdirSync(dir).sort().map((f) => [f, fs.readFileSync(path.join(dir, f), 'utf8')]));
}

function recorder() {
  const lines: string[] = [];
  return { lines, log: { info: (m: string) => lines.push(m), error: (m: string) => lines.push(m) } };
}

/** A real published story is the simplest guaranteed-valid fixture. */
function validStory(id: string): StoryV2 {
  const batch = JSON.parse(
    fs.readFileSync(path.join(__dirname, '..', '..', 'content', 'v2', 'stories', 'batch-09-renaissance-02.json'), 'utf8'),
  ) as StoryV2[];
  const first = batch[0];
  if (!first) throw new Error('fixture batch is empty');
  const story = structuredClone(first);
  return { ...story, id, slug: `${story.slug}-${id}` };
}

afterEach(() => {
  for (const dir of tempDirs.splice(0)) fs.rmSync(dir, { recursive: true, force: true });
});

describe('upsertStories', () => {
  it('writes nothing and never reports ADDED when another story in the same run is invalid', async () => {
    const dir = makeStoriesDir({ 'batch-a.json': [] });
    const before = snapshot(dir);
    const invalid = { ...validStory('st-901'), sources: [] } as unknown as StoryV2;
    const { lines, log } = recorder();

    const result = await upsertStories({ storiesDir: dir, batchName: 'batch-a.json', stories: [validStory('st-900'), invalid], log });

    expect(result.ok).toBe(false);
    expect(result.written).toEqual([]);
    expect(snapshot(dir)).toEqual(before);
    expect(lines.some((l) => l.startsWith('ADDED') || l.startsWith('UPDATED'))).toBe(false);
    expect(lines.some((l) => l.startsWith('NOT WRITTEN st-900'))).toBe(true);
    expect(lines.some((l) => l.startsWith('INVALID st-901'))).toBe(true);
  });

  it('reports ADDED only for a story that is actually on disk afterwards', async () => {
    const dir = makeStoriesDir({ 'batch-a.json': [] });
    const { lines, log } = recorder();

    const result = await upsertStories({ storiesDir: dir, batchName: 'batch-a.json', stories: [validStory('st-900')], log });

    expect(result.ok).toBe(true);
    expect(result.written).toEqual(['batch-a.json']);
    const saved = JSON.parse(fs.readFileSync(path.join(dir, 'batch-a.json'), 'utf8')) as StoryV2[];
    expect(saved.map((s) => s.id)).toEqual(['st-900']);
    expect(lines.filter((l) => l.startsWith('ADDED st-900 in batch-a.json'))).toHaveLength(1);
  });

  it('refuses a slug change and leaves the existing batch untouched', async () => {
    const original = validStory('st-900');
    const dir = makeStoriesDir({ 'batch-a.json': [original] });
    const before = snapshot(dir);
    const { lines, log } = recorder();

    const result = await upsertStories({
      storiesDir: dir,
      batchName: 'batch-a.json',
      stories: [{ ...original, slug: `${original.slug}-renamed` }],
      log,
    });

    expect(result.ok).toBe(false);
    expect(snapshot(dir)).toEqual(before);
    expect(lines.some((l) => l.startsWith('REFUSED st-900'))).toBe(true);
    expect(lines.some((l) => l.startsWith('UPDATED'))).toBe(false);
  });
});
