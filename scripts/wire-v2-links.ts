import fs from 'node:fs';
import path from 'node:path';
import type { AnthologyV2, StoryV2 } from '../src/domain/schemas/storyV2.ts';
import { ROOT_DIR } from './lib/contentLoader.ts';

function normalizeTokens(input: string): string[] {
  return input
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length >= 2);
}

function jaccard(a: Set<string>, b: Set<string>): number {
  if (a.size === 0 || b.size === 0) return 0;
  let inter = 0;
  for (const x of a) if (b.has(x)) inter++;
  return inter / (a.size + b.size - inter);
}

function countProseWords(story: StoryV2): number {
  const chunks: string[] = [];
  for (const b of story.blocks) {
    if (b.type === 'subheading' || b.type === 'paragraph' || b.type === 'callout') {
      chunks.push(b.text);
    } else if (b.type === 'deeper_note') {
      chunks.push(b.text);
    }
  }
  return chunks.join(' ').trim().split(/\s+/).filter(Boolean).length;
}

function main() {
  const v2Dir = path.join(ROOT_DIR, 'content', 'v2');
  const storiesDir = path.join(v2Dir, 'stories');
  const anthologiesPath = path.join(v2Dir, 'anthologies.json');
  const backlogPath = path.join(v2Dir, 'topic-backlog.json');

  const files = fs.readdirSync(storiesDir).filter((f) => f.endsWith('.json')).sort();
  const fileStories = new Map<string, StoryV2[]>();
  const allStories: StoryV2[] = [];

  for (const file of files) {
    const arr = JSON.parse(fs.readFileSync(path.join(storiesDir, file), 'utf8')) as StoryV2[];
    fileStories.set(file, arr);
    for (const s of arr) {
      s.wordCount = countProseWords(s);
      s.anthologyIds = [];
      s.relatedStoryIds = [];
      allStories.push(s);
    }
  }

  const anthologies = fs.existsSync(anthologiesPath)
    ? (JSON.parse(fs.readFileSync(anthologiesPath, 'utf8')) as AnthologyV2[])
    : [];

  const storyById = new Map(allStories.map((s) => [s.id, s]));
  for (const ant of anthologies) {
    let mins = 0;
    for (const sid of ant.storyIds) {
      const st = storyById.get(sid);
      if (st) {
        mins += st.readingMinutes;
        if (!st.anthologyIds.includes(ant.id)) {
          st.anthologyIds.push(ant.id);
        }
      }
    }
    if (mins > 0) ant.estimatedMinutes = mins;
  }
  fs.writeFileSync(anthologiesPath, JSON.stringify(anthologies, null, 2) + '\n', 'utf8');

  // Build symmetric related links (mix of topical affinity and cross-category curiosity)
  const relSets = new Map<string, Set<string>>();
  for (const s of allStories) relSets.set(s.id, new Set<string>());

  for (const s of allStories) {
    const myTopics = new Set(s.topics.map((t) => t.toLowerCase()));
    const myTags = new Set(s.searchTags.map((t) => t.toLowerCase()));
    const candidates = allStories
      .filter((other) => other.id !== s.id)
      .map((other) => {
        let score = 0;
        for (const t of other.topics) if (myTopics.has(t.toLowerCase())) score += 2.5;
        for (const tag of other.searchTags) if (myTags.has(tag.toLowerCase())) score += 1.5;
        if (other.anthologyIds.some((a) => s.anthologyIds.includes(a))) score += 2.0;
        if (other.categoryId !== s.categoryId) score += 0.8; // Encourage cross-domain discovery
        return { id: other.id, score };
      })
      .sort((a, b) => b.score - a.score || a.id.localeCompare(b.id));

    const mySet = relSets.get(s.id)!;
    for (const cand of candidates) {
      if (mySet.size >= 3) break;
      const otherSet = relSets.get(cand.id)!;
      if (otherSet.size >= 5) continue;
      mySet.add(cand.id);
      otherSet.add(s.id);
    }
  }

  for (const s of allStories) {
    s.relatedStoryIds = Array.from(relSets.get(s.id) ?? []).sort();
  }

  for (const [file, arr] of fileStories.entries()) {
    fs.writeFileSync(path.join(storiesDir, file), JSON.stringify(arr, null, 2) + '\n', 'utf8');
  }

  // Update backlog published flags
  const backlog = JSON.parse(fs.readFileSync(backlogPath, 'utf8')) as {
    totalTopics: number;
    generatedAt: string;
    items: Array<{
      topicId: string;
      categoryId: string;
      title: string;
      angle: string;
      format: string;
      topics: string[];
      sourceLead: string;
      appealScore: number;
      status: string;
    }>;
  };

  const storyTokens = allStories.map((s) => ({
    id: s.id,
    categoryId: s.categoryId,
    tokens: new Set(normalizeTokens(s.title)),
  }));

  let markedPublished = 0;
  for (const item of backlog.items) {
    const itTokens = new Set(normalizeTokens(item.title));
    const matched = storyTokens.some(
      (st) => st.categoryId === item.categoryId && jaccard(st.tokens, itTokens) >= 0.45,
    );
    if (matched) {
      item.status = 'published';
      markedPublished++;
    } else {
      item.status = 'queued';
    }
  }

  fs.writeFileSync(backlogPath, JSON.stringify(backlog, null, 2) + '\n', 'utf8');

  const perCategory: Record<string, number> = {};
  const perFormat: Record<string, number> = {};
  for (const s of allStories) {
    perCategory[s.categoryId] = (perCategory[s.categoryId] ?? 0) + 1;
    perFormat[s.format] = (perFormat[s.format] ?? 0) + 1;
  }

  const checkpoint = {
    version: '2.0.0',
    checkpointAt: '2026-12-07',
    publishedStories: allStories.length,
    publishedAnthologies: anthologies.length,
    backlogTotal: backlog.items.length,
    backlogMarkedPublished: markedPublished,
    backlogQueuedRemaining: backlog.items.length - markedPublished,
    perCategory,
    perFormat,
    nextBatchRecommendation: 'Batch 04 (25 bai cho các chuyên mục còn thiếu từ topic-backlog.json)',
  };

  fs.writeFileSync(path.join(v2Dir, 'checkpoint.json'), JSON.stringify(checkpoint, null, 2) + '\n', 'utf8');
  console.log(
    `Wired ${allStories.length} stories (${anthologies.length} anthologies), updated ${markedPublished}/${backlog.items.length} backlog topics.`,
  );
}

main();
