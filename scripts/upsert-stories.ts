/**
 * Writes edited or new stories into content/v2/stories without disturbing anything else.
 *
 *   npx tsx scripts/upsert-stories.ts <batch file for new stories> <story.json|story.mjs> [...]
 *
 * An existing story stays in its own batch file and keeps its id, slug, anthology membership and
 * legacy origin; a changed slug is refused because it would break saved links and reading history.
 * Word count, reading time and audio time are computed from the prose with countStoryWords().
 */
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { StoryV2Schema, type StoryV2 } from '../src/domain/schemas/storyV2.ts';
import { ROOT_DIR } from './lib/contentLoader.ts';

const STORIES_DIR = path.join(ROOT_DIR, 'content', 'v2', 'stories');

/** Same count as scripts/wire-v2-links.ts and validate-v2.ts: prose blocks, split on whitespace. */
export function countStoryWords(story: Pick<StoryV2, 'blocks'>): number {
  const chunks: string[] = [];
  for (const block of story.blocks) {
    if (block.type === 'paragraph' || block.type === 'subheading' || block.type === 'callout' || block.type === 'deeper_note') {
      chunks.push(block.text);
    }
  }
  return chunks.join(' ').trim().split(/\s+/).filter(Boolean).length;
}

/** Silent reading of Vietnamese syllables at about 200 a minute; listening at about 150. */
export function readingMinutesFor(words: number): number {
  return Math.max(1, Math.round(words / 200));
}
export function audioMinutesFor(words: number): number {
  return Math.max(1, Math.round(words / 150));
}

async function loadStory(file: string): Promise<StoryV2> {
  if (file.endsWith('.json')) return JSON.parse(fs.readFileSync(file, 'utf8')) as StoryV2;
  const mod = (await import(pathToFileURL(path.resolve(file)).href)) as { default: StoryV2 };
  return structuredClone(mod.default);
}

async function main() {
  const [batchName, ...storyFiles] = process.argv.slice(2);
  if (!batchName || storyFiles.length === 0) throw new Error('Usage: upsert-stories.ts <new-batch.json> <story files...>');
  const files = fs.readdirSync(STORIES_DIR).filter((f) => f.endsWith('.json')).sort();
  const batches = new Map(files.map((f) => [f, JSON.parse(fs.readFileSync(path.join(STORIES_DIR, f), 'utf8')) as StoryV2[]]));
  if (!batches.has(batchName)) batches.set(batchName, []);

  let failed = false;
  const changed = new Set<string>();
  for (const file of storyFiles) {
    const story = await loadStory(file);
    const home = [...batches.entries()].find(([, arr]) => arr.some((s) => s.id === story.id));
    const old = home?.[1].find((s) => s.id === story.id);
    if (old && old.slug !== story.slug) {
      console.error(`REFUSED ${story.id}: slug ${old.slug} -> ${story.slug} would break saved links`);
      failed = true;
      continue;
    }
    const words = countStoryWords(story);
    const merged: StoryV2 = {
      ...story,
      anthologyIds: old?.anthologyIds ?? story.anthologyIds ?? [],
      relatedStoryIds: story.relatedStoryIds ?? old?.relatedStoryIds ?? [],
      ...(old?.legacyOriginId ? { legacyOriginId: old.legacyOriginId } : {}),
      wordCount: words,
      readingMinutes: readingMinutesFor(words),
      audioMeta: { ...(old?.audioMeta ?? {}), ...(story.audioMeta ?? {}), estimatedMinutes: audioMinutesFor(words) },
    };
    const parsed = StoryV2Schema.safeParse(merged);
    if (!parsed.success) {
      console.error(`INVALID ${story.id}:\n  ${parsed.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`).join('\n  ')}`);
      failed = true;
      continue;
    }
    if (home) {
      const arr = home[1];
      arr[arr.findIndex((s) => s.id === story.id)] = merged;
      changed.add(home[0]);
    } else {
      batches.get(batchName)!.push(merged);
      changed.add(batchName);
    }
    console.log(`${old ? 'UPDATED' : 'ADDED'} ${story.id} in ${home?.[0] ?? batchName}: ${words} words, ${merged.readingMinutes} min`);
  }
  if (failed) {
    process.exitCode = 1;
    return;
  }
  for (const name of changed) {
    const arr = batches.get(name)!;
    fs.writeFileSync(path.join(STORIES_DIR, name), `${JSON.stringify(arr, null, 2)}\n`, 'utf8');
  }
}

if (process.argv[1]?.endsWith('upsert-stories.ts')) void main();
