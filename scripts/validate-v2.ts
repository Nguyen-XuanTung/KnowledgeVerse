import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import {
  AnthologyV2Schema,
  CategoryIdV2Schema,
  CategoryV2Schema,
  StoryV2Schema,
  type AnthologyV2,
  type CategoryV2,
  type StoryV2,
} from '../src/domain/schemas/storyV2.ts';
import { SIMULATION_CATALOG } from '../src/simulations/catalog.ts';
import { loadCorpus, ROOT_DIR } from './lib/contentLoader.ts';

const EM_OR_EN_DASH = /[\u2014\u2013]/;
const SPACED_HYPHEN = /\s-\s/;
const EMOJI_RE = /\p{Extended_Pictographic}/u;

const BANNED_CLICHES = [
  'trong thế giới hiện đại ngày nay',
  'bạn có bao giờ tự hỏi',
  'hãy cùng khám phá',
  'hành trình kỳ diệu',
  'hành trình đầy kỳ thú',
  'một sự thật đáng kinh ngạc',
  'điều này cho chúng ta thấy rằng',
  'không chỉ đơn thuần là',
  'qua đó, chúng ta có thể thấy',
  'tóm lại, đây là một minh chứng',
  'tóm lại có thể nói rằng',
  'không thể phủ nhận rằng',
  'đóng vai trò vô cùng quan trọng',
  'chìa khóa mở ra cánh cửa',
  'bức tranh đầy màu sắc',
  'trên hành trình chinh phục tri thức',
  'mở ra một thế giới mới',
];

const PLACEHOLDER_RE = /\b(TODO|TBD|Lorem ipsum|placeholder)\b/i;

function stripAllowedFormatting(input: string): string {
  return input
    .replace(/^\s*-\s+/gm, '')
    .replace(/\$\$[\s\S]*?\$\$/g, ' ')
    .replace(/\$[^$\n]+\$/g, ' ')
    .replace(/(?:[A-Za-z0-9_%)\]]|\d)\s-\s(?=[A-Za-z0-9_([\]]|\d)/g, ' ')
    .replace(/https?:\/\/\S+/g, ' ');
}

function normalizeText(input: string): string {
  return input
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function wordNgrams(text: string, n: number): Set<string> {
  const words = normalizeText(text).split(' ').filter(Boolean);
  const out = new Set<string>();
  for (let i = 0; i <= words.length - n; i++) {
    out.add(words.slice(i, i + n).join(' '));
  }
  return out;
}

function jaccard(a: Set<string>, b: Set<string>): number {
  if (a.size === 0 || b.size === 0) return 0;
  let inter = 0;
  for (const x of a) if (b.has(x)) inter++;
  return inter / (a.size + b.size - inter);
}

function checkTextAntiSlop(loc: string, text: string, errors: string[], options?: { isQuickRead?: boolean; checkBold?: boolean }) {
  if (!text) return;
  const cleaned = stripAllowedFormatting(text);

  if (EM_OR_EN_DASH.test(cleaned)) {
    errors.push(`[${loc}] Forbidden em-dash or en-dash detected: "${text.slice(0, 80)}"`);
  }
  if (SPACED_HYPHEN.test(cleaned)) {
    errors.push(`[${loc}] Forbidden spaced hyphen (" - ") detected: "${text.slice(0, 80)}"`);
  }
  if (EMOJI_RE.test(cleaned)) {
    errors.push(`[${loc}] Forbidden emoji detected: "${text.slice(0, 80)}"`);
  }
  if (PLACEHOLDER_RE.test(cleaned)) {
    errors.push(`[${loc}] Placeholder token detected: "${text.slice(0, 80)}"`);
  }

  const lower = cleaned.toLowerCase();
  for (const phrase of BANNED_CLICHES) {
    if (lower.includes(phrase)) {
      errors.push(`[${loc}] Banned AI-slop phrase "${phrase}"`);
    }
  }

  if (options?.checkBold) {
    const boldMatches = text.match(/\*\*[^*]+\*\*/g) ?? [];
    if (boldMatches.length > 5) {
      errors.push(`[${loc}] Excessive bold formatting (${boldMatches.length} spans in one block)`);
    }
  }
}

export function v3VideoCountError(format: StoryV2['format'], count: number): string | undefined {
  if (format === 'quick_read') {
    return count > 1 ? `quick_read allows at most 1 inline video block (found ${count})` : undefined;
  }
  return count < 1 ? `${format} requires >= 1 verified inline video block` : undefined;
}

export function loadV2Data() {
  const v2Dir = path.join(ROOT_DIR, 'content', 'v2');
  const categoriesPath = path.join(v2Dir, 'categories.json');
  const storiesDir = path.join(v2Dir, 'stories');
  const anthologiesPath = path.join(v2Dir, 'anthologies.json');
  const backlogPath = path.join(v2Dir, 'topic-backlog.json');

  const categories = fs.existsSync(categoriesPath)
    ? (JSON.parse(fs.readFileSync(categoriesPath, 'utf8')) as CategoryV2[])
    : [];

  const stories: StoryV2[] = [];
  if (fs.existsSync(storiesDir)) {
    const files = fs.readdirSync(storiesDir).filter((f) => f.endsWith('.json')).sort();
    for (const file of files) {
      const data = JSON.parse(fs.readFileSync(path.join(storiesDir, file), 'utf8')) as unknown;
      if (Array.isArray(data)) stories.push(...(data as StoryV2[]));
    }
  }

  const anthologies = fs.existsSync(anthologiesPath)
    ? (JSON.parse(fs.readFileSync(anthologiesPath, 'utf8')) as AnthologyV2[])
    : [];

  const backlog = fs.existsSync(backlogPath)
    ? (JSON.parse(fs.readFileSync(backlogPath, 'utf8')) as {
        totalTopics: number;
        items: Array<{ topicId: string; categoryId: string; title: string; angle: string; sourceLead?: string; status: string }>;
      })
    : { totalTopics: 0, items: [] };

  return { categories, stories, anthologies, backlog };
}

function main() {
  const errors: string[] = [];
  const { categories, stories, anthologies, backlog } = loadV2Data();
  const corpus = loadCorpus();

  // 1. Categories validation
  if (categories.length !== CategoryIdV2Schema.options.length) {
    errors.push(`[categories] Expected exactly ${CategoryIdV2Schema.options.length} categories, got ${categories.length}`);
  }
  const catIds = new Set<string>();
  for (const cat of categories) {
    const res = CategoryV2Schema.safeParse(cat);
    if (!res.success) {
      res.error.issues.forEach((i) => errors.push(`[category:${cat.id}] ${i.path.join('.')}: ${i.message}`));
    }
    if (catIds.has(cat.id)) errors.push(`[categories] Duplicate category id ${cat.id}`);
    catIds.add(cat.id);
    checkTextAntiSlop(`category:${cat.id}`, `${cat.title} ${cat.tagline} ${cat.description}`, errors);
  }

  // 2. Topic backlog validation (>= 1,500 unique entries)
  if (backlog.items.length < 1500) {
    errors.push(`[backlog] Expected >= 1,500 topic ideas, got ${backlog.items.length}`);
  }
  const seenBacklogTitles = new Set<string>();
  for (const item of backlog.items) {
    if (!catIds.has(item.categoryId)) {
      errors.push(`[backlog:${item.topicId}] Unknown categoryId ${item.categoryId}`);
    }
    const norm = normalizeText(item.title);
    if (seenBacklogTitles.has(norm)) {
      errors.push(`[backlog:${item.topicId}] Duplicate normalized title: "${item.title}"`);
    }
    seenBacklogTitles.add(norm);
    checkTextAntiSlop(`backlog:${item.topicId}`, `${item.title} ${item.angle}`, errors);
  }

  // 3. Asset, Video & Simulation lookup maps
  const verifiedAssetMap = new Map(
    corpus.assets
      .filter((a) => a.reviewStatus !== 'draft' && a.commercialReuseStatus !== 'excluded_nc')
      .map((a) => [a.assetId, a]),
  );
  const verifiedVideoMap = new Map(
    corpus.videos.filter((v) => v.availabilityStatus === 'available').map((v) => [v.videoId, v]),
  );
  const simIds = new Set(SIMULATION_CATALOG.map((s) => s.id));

  // 4. Stories validation (if stories directory is populated)
  const seenStoryIds = new Set<string>();
  const seenStorySlugs = new Set<string>();
  const seenStoryTitles = new Set<string>();
  const publishedStories = stories.filter((s) => s.editorialStatus === 'published');
  const opening3Grams = new Map<string, number>();
  const storyNgrams: Array<{ id: string; grams: Set<string> }> = [];

  for (const story of stories) {
    const parsed = StoryV2Schema.safeParse(story);
    if (!parsed.success) {
      parsed.error.issues.forEach((i) => errors.push(`[story:${story.id}] ${i.path.join('.')}: ${i.message}`));
    }

    if (seenStoryIds.has(story.id)) errors.push(`[story] Duplicate ID ${story.id}`);
    seenStoryIds.add(story.id);
    if (seenStorySlugs.has(story.slug)) errors.push(`[story:${story.id}] Duplicate slug ${story.slug}`);
    seenStorySlugs.add(story.slug);
    const normTitle = normalizeText(story.title);
    if (seenStoryTitles.has(normTitle)) errors.push(`[story:${story.id}] Duplicate title "${story.title}"`);
    seenStoryTitles.add(normTitle);

    checkTextAntiSlop(`story:${story.id}.title`, story.title, errors);
    checkTextAntiSlop(`story:${story.id}.dek`, story.dek, errors);
    if (story.heroCaptionVi) checkTextAntiSlop(`story:${story.id}.heroCaption`, story.heroCaptionVi, errors);
    if (story.epistemicNote) checkTextAntiSlop(`story:${story.id}.epistemicNote`, story.epistemicNote, errors);

    if (story.heroAssetId) {
      const asset = verifiedAssetMap.get(story.heroAssetId);
      if (!asset) {
        errors.push(`[story:${story.id}] Unknown or unverified heroAssetId ${story.heroAssetId}`);
      } else if (!fs.existsSync(path.join(ROOT_DIR, 'public', asset.localPath))) {
        errors.push(`[story:${story.id}] Missing hero asset file on disk: public${asset.localPath}`);
      }
    }

    // Check rubric math & publish gate
    const r = story.review;
    const sum =
      r.accuracyAndFactCheck +
      r.clarityAndAccessibility +
      r.topicAppeal +
      r.storytellingQuality +
      r.naturalVietnamese +
      r.originality +
      r.presentation;
    if (sum !== r.totalScore) {
      errors.push(`[story:${story.id}] Rubric sum (${sum}) !== totalScore (${r.totalScore})`);
    }
    if (story.editorialStatus === 'published') {
      if (story.verificationStatus !== 'verified') {
        errors.push(`[story:${story.id}] Published story must have verificationStatus === 'verified'`);
      }
      if (r.totalScore < 85) {
        errors.push(`[story:${story.id}] Published story score ${r.totalScore} < 85 publish gate`);
      }
    }

    // Category-specific & domain epistemic guardrails
    if (story.categoryId === 'neu-nhu' && !story.whatIfAssumptions) {
      errors.push(`[story:${story.id}] Category 'neu-nhu' requires explicit whatIfAssumptions`);
    }
    const sensitiveTopics = new Set(['y học', 'sức khỏe', 'não bộ', 'tâm lý', 'tài chính', 'giấc ngủ']);
    if (
      ['bo-nao-ky-la', 'tien-bac-cuoc-song', 'chua-co-loi-giai'].includes(story.categoryId) ||
      story.topics.some((t) => sensitiveTopics.has(t.toLowerCase()))
    ) {
      if (!story.epistemicNote) {
        errors.push(`[story:${story.id}] Requires epistemicNote due to sensitive or open-question category/topics`);
      }
    }

    // Source verification (no bare homepage URLs)
    for (const src of story.sources) {
      try {
        const u = new URL(src.url);
        if (u.pathname === '/' || u.pathname === '') {
          errors.push(`[story:${story.id}] Bare homepage URL disallowed in source: ${src.url}`);
        }
      } catch {
        errors.push(`[story:${story.id}] Invalid source URL: ${src.url}`);
      }
      checkTextAntiSlop(`story:${story.id}.source`, `${src.title} ${src.claimNote}`, errors);
    }

    // Blocks validation + word count + subheading discipline
    let subheadings = 0;
    let firstParagraph = '';
    const proseChunks: string[] = [];
    const uniqueVisualAssetIds = new Set<string>();
    if (story.heroAssetId) uniqueVisualAssetIds.add(story.heroAssetId);
    let videoCount = 0;
    for (const block of story.blocks) {
      if (block.type === 'subheading') {
        subheadings++;
        checkTextAntiSlop(`story:${story.id}.${block.id}`, block.text, errors);
        proseChunks.push(block.text);
      } else if (block.type === 'paragraph' || block.type === 'callout') {
        if (block.type === 'paragraph' && !firstParagraph) firstParagraph = block.text;
        checkTextAntiSlop(`story:${story.id}.${block.id}`, block.text, errors, { checkBold: true });
        proseChunks.push(block.text);
      } else if (block.type === 'deeper_note') {
        checkTextAntiSlop(`story:${story.id}.${block.id}`, `${block.title} ${block.text}`, errors);
        proseChunks.push(block.text);
      } else if (block.type === 'figure') {
        uniqueVisualAssetIds.add(block.assetId);
        const asset = verifiedAssetMap.get(block.assetId);
        if (!asset) {
          errors.push(`[story:${story.id}.${block.id}] Unknown or unverified figure assetId ${block.assetId}`);
        } else if (!fs.existsSync(path.join(ROOT_DIR, 'public', asset.localPath))) {
          errors.push(`[story:${story.id}.${block.id}] Missing asset file on disk: public${asset.localPath}`);
        }
        checkTextAntiSlop(`story:${story.id}.${block.id}`, block.captionVi, errors);
      } else if (block.type === 'simulation') {
        if (!simIds.has(block.simulationId)) {
          errors.push(`[story:${story.id}.${block.id}] Unknown simulationId ${block.simulationId}`);
        }
        checkTextAntiSlop(`story:${story.id}.${block.id}`, block.captionVi, errors);
      } else if (block.type === 'video') {
        videoCount++;
        const vid = verifiedVideoMap.get(block.videoId);
        if (!vid) {
          errors.push(`[story:${story.id}.${block.id}] Unknown or unavailable videoId ${block.videoId}`);
        }
        checkTextAntiSlop(`story:${story.id}.${block.id}`, block.captionVi, errors);
        if (block.highlightMoments) {
          for (const hm of block.highlightMoments) {
            checkTextAntiSlop(`story:${story.id}.${block.id}.moment`, `${hm.time} ${hm.label}`, errors);
          }
        }
      }
    }

    if (story.format === 'quick_read' && subheadings > 2) {
      errors.push(`[story:${story.id}] quick_read story has too many subheadings (${subheadings})`);
    }
    if (story.format === 'story' && subheadings > 6) {
      errors.push(`[story:${story.id}] standard story has excessive subheadings (${subheadings})`);
    }
    if (story.format === 'deep_explore' && subheadings > 10) {
      errors.push(`[story:${story.id}] deep_explore story has excessive subheadings (${subheadings})`);
    }

    if (story.edition === '3.0') {
      if (!story.heroAssetId || !story.heroCaptionVi) {
        errors.push(`[story:${story.id}] Edition 3.0 story requires heroAssetId and heroCaptionVi`);
      }
      if (!story.storytellingMode) {
        errors.push(`[story:${story.id}] Edition 3.0 story requires storytellingMode`);
      }
      if (story.sources.length < 2) {
        errors.push(`[story:${story.id}] Edition 3.0 story requires >= 2 verified sources`);
      }
      const minVisuals = story.format === 'quick_read' ? 3 : story.format === 'story' ? 5 : 9;
      if (uniqueVisualAssetIds.size < minVisuals) {
        errors.push(
          `[story:${story.id}] Edition 3.0 ${story.format} requires >= ${minVisuals} unique visuals (found ${uniqueVisualAssetIds.size})`,
        );
      }
      const videoError = v3VideoCountError(story.format, videoCount);
      if (videoError) {
        errors.push(`[story:${story.id}] Edition 3.0 ${videoError}`);
      }
      const minWords = story.format === 'quick_read' ? 500 : story.format === 'story' ? 1000 : 2500;
      if (story.wordCount < minWords) {
        errors.push(`[story:${story.id}] Edition 3.0 ${story.format} requires wordCount >= ${minWords} (got ${story.wordCount})`);
      }
    }

    const bodyWords = proseChunks.join(' ').trim().split(/\s+/).filter(Boolean).length;
    if (Math.abs(bodyWords - story.wordCount) > Math.max(80, story.wordCount * 0.35)) {
      errors.push(`[story:${story.id}] Declared wordCount (${story.wordCount}) diverges widely from prose words (${bodyWords})`);
    }

    if (firstParagraph) {
      const first3 = normalizeText(firstParagraph).split(' ').slice(0, 3).join(' ');
      if (first3) opening3Grams.set(first3, (opening3Grams.get(first3) ?? 0) + 1);
    }

    const grams = wordNgrams(proseChunks.join(' '), 4);
    for (const prev of storyNgrams) {
      const sim = jaccard(grams, prev.grams);
      if (sim > 0.35) {
        errors.push(`[story:${story.id}] Near-duplicate prose with ${prev.id} (4-gram Jaccard ${sim.toFixed(2)})`);
      }
    }
    storyNgrams.push({ id: story.id, grams });
  }

  // Opening diversity check once batch >= 20
  if (publishedStories.length >= 20) {
    for (const [opener, count] of opening3Grams.entries()) {
      if (count / publishedStories.length > 0.15) {
        errors.push(`[stories] Opening 3-gram "${opener}" repeats in ${count}/${publishedStories.length} (>15%) stories`);
      }
    }
  }

  // Cross-links check
  const publishedIdSet = new Set(publishedStories.map((s) => s.id));
  for (const story of publishedStories) {
    for (const relId of story.relatedStoryIds) {
      if (!publishedIdSet.has(relId) || relId === story.id) {
        errors.push(`[story:${story.id}] Invalid relatedStoryId ${relId}`);
      }
    }
  }

  // 5. Anthologies validation
  const seenAntIds = new Set<string>();
  const seenAntSlugs = new Set<string>();
  for (const ant of anthologies) {
    const res = AnthologyV2Schema.safeParse(ant);
    if (!res.success) {
      res.error.issues.forEach((i) => errors.push(`[anthology:${ant.id}] ${i.path.join('.')}: ${i.message}`));
    }
    if (seenAntIds.has(ant.id)) errors.push(`[anthology] Duplicate id ${ant.id}`);
    seenAntIds.add(ant.id);
    if (seenAntSlugs.has(ant.slug)) errors.push(`[anthology:${ant.id}] Duplicate slug ${ant.slug}`);
    seenAntSlugs.add(ant.slug);
    checkTextAntiSlop(`anthology:${ant.id}`, `${ant.title} ${ant.subtitle} ${ant.editorialIntro}`, errors);

    if (ant.heroAssetId && !verifiedAssetMap.has(ant.heroAssetId)) {
      errors.push(`[anthology:${ant.id}] Unknown heroAssetId ${ant.heroAssetId}`);
    }
    const chapterSet = new Set<string>();
    for (const sid of ant.storyIds) {
      if (!publishedIdSet.has(sid)) {
        errors.push(`[anthology:${ant.id}] References missing or unpublished story ${sid}`);
      }
      if (chapterSet.has(sid)) {
        errors.push(`[anthology:${ant.id}] Duplicate story ${sid} inside anthology`);
      }
      chapterSet.add(sid);
    }
    if (ant.chapterTransitions) {
      for (const [sid, transition] of Object.entries(ant.chapterTransitions)) {
        if (!chapterSet.has(sid)) {
          errors.push(`[anthology:${ant.id}] chapterTransitions key ${sid} is not in storyIds`);
        }
        checkTextAntiSlop(`anthology:${ant.id}.transition.${sid}`, transition, errors);
      }
    }
  }

  // 5b. Category themes: every published story of a themed category sits on exactly one theme.
  for (const cat of categories) {
    if (!cat.themes) continue;
    const own = new Set(stories.filter((s) => s.categoryId === cat.id && s.editorialStatus === 'published').map((s) => s.id));
    const placed = new Map<string, string>();
    const themeIds = new Set<string>();
    for (const theme of cat.themes) {
      if (themeIds.has(theme.id)) errors.push(`[category:${cat.id}] Duplicate theme id ${theme.id}`);
      themeIds.add(theme.id);
      checkTextAntiSlop(`category:${cat.id}.theme.${theme.id}`, theme.title, errors);
      for (const sid of theme.storyIds) {
        if (!own.has(sid)) errors.push(`[category:${cat.id}] Theme ${theme.id} lists ${sid}, which is not a published story of this category`);
        const earlier = placed.get(sid);
        if (earlier) errors.push(`[category:${cat.id}] ${sid} sits on both ${earlier} and ${theme.id}`);
        placed.set(sid, theme.id);
      }
    }
    for (const sid of own) {
      if (!placed.has(sid)) errors.push(`[category:${cat.id}] ${sid} is not on any theme`);
    }
  }

  // 5c. Map markers that point at a story must name a published story.
  const mapsPath = path.join(ROOT_DIR, 'content', 'maps', 'thematic-maps.json');
  if (fs.existsSync(mapsPath)) {
    const publishedSlugs = new Set(stories.filter((s) => s.editorialStatus === 'published').map((s) => s.slug));
    const maps = JSON.parse(fs.readFileSync(mapsPath, 'utf8')) as Array<{ id: string; markers: Array<{ id: string; storySlug?: string }> }>;
    const mapIds = new Set(maps.map((map) => map.id));
    for (const cat of categories) {
      if (cat.mapId && !mapIds.has(cat.mapId)) errors.push(`[category:${cat.id}] Unknown mapId ${cat.mapId}`);
    }
    for (const map of maps) {
      for (const marker of map.markers) {
        if (marker.storySlug && !publishedSlugs.has(marker.storySlug)) {
          errors.push(`[map:${map.id}] Marker ${marker.id} links to ${marker.storySlug}, which is not a published story`);
        }
      }
    }
  }

  // 6. Check docs/*.md anti-slop
  const docsDir = path.join(ROOT_DIR, 'docs');
  if (fs.existsSync(docsDir)) {
    for (const file of fs.readdirSync(docsDir).filter((f) => f.endsWith('.md'))) {
      const content = fs.readFileSync(path.join(docsDir, file), 'utf8');
      let inFence = false;
      content.split(/\r?\n/).forEach((line, idx) => {
        if (line.trim().startsWith('```')) {
          inFence = !inFence;
          return;
        }
        if (inFence || line.trim().startsWith('|') || line.trim().startsWith('---')) return;
        checkTextAntiSlop(`docs/${file}:${idx + 1}`, line, errors);
      });
    }
  }

  if (errors.length > 0) {
    console.error(`KnowledgeVerse 2.0 validation failed with ${errors.length} issue(s):`);
    for (const err of errors.slice(0, 60)) console.error(`  - ${err}`);
    if (errors.length > 60) console.error(`  ... and ${errors.length - 60} more`);
    process.exit(1);
  }

  console.log(
    `KnowledgeVerse 2.0 validation passed: ${categories.length} categories, ${backlog.items.length} backlog topics, ${publishedStories.length} published stories (${stories.length} total), ${anthologies.length} anthologies.`,
  );
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  main();
}
