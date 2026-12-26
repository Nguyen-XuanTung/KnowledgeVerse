import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { SIMULATION_CATALOG } from '../src/simulations/catalog.ts';
import { buildExactField } from '../src/domain/search/searchEngine.ts';
import { loadCorpus, ROOT_DIR } from './lib/contentLoader.ts';
import { computeCanonicalStats } from './lib/corpusStats.ts';
import { loadV2Data } from './validate-v2.ts';

function removeDiacritics(input: string): string {
  return input
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase();
}

function writeJson(filePath: string, data: unknown) {
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(filePath, JSON.stringify(data), 'utf8');
}

function main() {
  const corpus = loadCorpus();
  const outDir = path.join(ROOT_DIR, 'public', 'content');
  fs.rmSync(outDir, { recursive: true, force: true });
  fs.mkdirSync(outDir, { recursive: true });

  // Filter out draft/withdrawn content from published output
  const publishedLessons = corpus.lessons.filter(
    (l) => l.verificationStatus !== 'draft' && l.verificationStatus !== 'withdrawn',
  );
  const publishedLessonIds = new Set(publishedLessons.map((l) => l.id));

  const publishedWhatIf = corpus.whatIfArticles.filter(
    (w) => w.verificationStatus !== 'draft' && w.verificationStatus !== 'withdrawn',
  );

  const publishedAssets = corpus.assets.filter(
    (a) => a.reviewStatus !== 'draft' && a.commercialReuseStatus !== 'excluded_nc',
  );
  const publishedVideos = corpus.videos.filter((v) => v.availabilityStatus === 'available');
  const publishedMyths = corpus.myths.filter((m) => m.verificationStatus !== 'draft');

  // Core taxonomy & registries (small, fast JSON files)
  writeJson(path.join(outDir, 'taxonomy.json'), {
    version: '1.0.0',
    generatedAt: new Date().toISOString(),
    domains: corpus.domains,
    branches: corpus.branches,
    paths: corpus.paths,
  });

  writeJson(path.join(outDir, 'graph.json'), {
    concepts: corpus.concepts,
    edges: corpus.edges,
  });

  writeJson(path.join(outDir, 'registries.json'), {
    sources: corpus.sources,
    claims: [],
    licenses: corpus.licenses,
    assets: publishedAssets,
    videos: publishedVideos,
  });

  // Sharded domain bundles so client never downloads all lessons at once
  const lessonIndex: Array<{
    id: string;
    slug: string;
    title: string;
    domainId: string;
    branchId: string;
    difficulty: string;
    readingMinutesQuick: number;
    readingMinutesExplore: number;
    readingMinutesDeep: number;
    heroAssetId: string;
    tags: string[];
    aliases: string[];
    isDeepDive: boolean;
    epistemicStatus: string;
    simulationId?: string;
    videoCount: number;
    quickSummary: string;
  }> = [];

  for (const domain of corpus.domains) {
    const domLessons = publishedLessons.filter((l) => l.domainId === domain.id);
    const domLessonIds = new Set(domLessons.map((l) => l.id));
    const domQuizzes = corpus.quizzes.filter((q) => q.domainId === domain.id && publishedLessonIds.has(q.lessonId));
    const domClaims = corpus.claims.filter((c) => domLessonIds.has(c.lessonId));
    writeJson(path.join(outDir, 'domains', `${domain.id}.json`), {
      domain,
      lessons: domLessons,
      quizzes: domQuizzes,
      claims: domClaims,
    });

    for (const l of domLessons) {
      lessonIndex.push({
        id: l.id,
        slug: l.slug,
        title: l.title,
        domainId: l.domainId,
        branchId: l.branchId,
        difficulty: l.difficulty,
        readingMinutesQuick: l.readingMinutesQuick,
        readingMinutesExplore: l.readingMinutesExplore,
        readingMinutesDeep: l.readingMinutesDeep,
        heroAssetId: l.heroAssetId,
        tags: l.tags,
        aliases: l.aliases,
        isDeepDive: l.isDeepDive,
        epistemicStatus: l.epistemicStatus,
        simulationId: l.simulationId,
        videoCount: l.videoIds.length,
        quickSummary: l.quickSummary,
      });
    }
  }

  writeJson(path.join(outDir, 'lessons-index.json'), lessonIndex);
  writeJson(path.join(outDir, 'myths.json'), publishedMyths);
  writeJson(path.join(outDir, 'big-questions.json'), corpus.bigQuestions);
  writeJson(path.join(outDir, 'timelines.json'), corpus.timelines);
  writeJson(path.join(outDir, 'maps.json'), corpus.maps);

  // Sharded What If? index & per-group bundles (only published articles, zero candidates/drafts)
  const whatIfIndex = publishedWhatIf.map((w) => ({
    id: w.id,
    slug: w.slug,
    question: w.question,
    groupId: w.groupId,
    primaryDomainId: w.primaryDomainId,
    secondaryDomainIds: w.secondaryDomainIds,
    feasibilityCategory: w.feasibilityCategory,
    difficulty: w.difficulty,
    readingMinutesQuick: w.readingMinutesQuick,
    readingMinutesExplore: w.readingMinutesExplore,
    readingMinutesDeep: w.readingMinutesDeep,
    heroAssetId: w.heroAssetId,
    visualCount: new Set([w.heroAssetId, ...w.visualAssetIds]).size,
    videoCount: w.videoIds.length,
    simulationId: w.simulationId,
    hasCalculation: Boolean(w.calculationBlock),
    hasInteractiveCalc: Boolean(w.calculationBlock?.computePreset && w.calculationBlock.interactiveInputs?.length),
    shortAnswer: w.shortAnswer,
    hypothesisSummary: w.hypothesisSummary,
    tags: w.tags,
    aliases: w.aliases,
    revision: w.revision,
    lastReviewedDate: w.lastReviewedDate,
  }));

  writeJson(path.join(outDir, 'what-if', 'index.json'), {
    groups: corpus.whatIfGroups,
    articles: whatIfIndex,
    collections: corpus.editorialCollections,
  });

  for (const grp of corpus.whatIfGroups) {
    const grpArticles = publishedWhatIf.filter((w) => w.groupId === grp.id);
    const grpIds = new Set(grpArticles.map((w) => w.id));
    const grpQuizzes = corpus.whatIfQuizzes.filter((q) => grpIds.has(q.lessonId));
    const grpClaims = corpus.claims.filter((c) => grpIds.has(c.lessonId));
    writeJson(path.join(outDir, 'what-if', 'groups', `${grp.id}.json`), {
      group: grp,
      articles: grpArticles,
      quizzes: grpQuizzes,
      claims: grpClaims,
    });
  }

  // Copy GeoJSON files into public/content/geo/
  const geoSrcDir = path.join(ROOT_DIR, 'content', 'maps', 'geo');
  if (fs.existsSync(geoSrcDir)) {
    const geoDstDir = path.join(outDir, 'geo');
    fs.mkdirSync(geoDstDir, { recursive: true });
    for (const file of fs.readdirSync(geoSrcDir)) {
      if (file.endsWith('.json') || file.endsWith('.geojson')) {
        fs.copyFileSync(path.join(geoSrcDir, file), path.join(geoDstDir, file));
      }
    }
  }

  // Build search documents across core + What If? + interactive entities
  const coreSearchDocs = [
    ...publishedLessons.map((l) => ({
      id: l.id,
      kind: 'lesson' as const,
      title: l.title,
      titleNorm: removeDiacritics(l.title),
      domainId: l.domainId,
      route: `/lesson/${l.id}`,
      snippet: l.quickSummary,
      keywords: removeDiacritics([l.title, ...l.tags, ...l.aliases, l.quickSummary].join(' ')),
    })),
    ...publishedVideos.map((v) => ({
      id: v.videoId,
      kind: 'video' as const,
      title: v.titleVi,
      titleNorm: removeDiacritics(`${v.titleVi} ${v.title}`),
      domainId: v.domainId,
      route: `/videos?v=${v.videoId}`,
      snippet: v.whyWatch,
      keywords: removeDiacritics([v.titleVi, v.title, v.channel, ...v.relatedTopics, ...v.keyConcepts].join(' ')),
    })),
    ...publishedAssets.map((a) => ({
      id: a.assetId,
      kind: 'asset' as const,
      title: a.title,
      titleNorm: removeDiacritics(a.title),
      domainId: '',
      route: `/explore?asset=${a.assetId}`,
      snippet: a.captionVi,
      keywords: removeDiacritics([a.title, a.altVi, a.captionVi, a.mediaKind].join(' ')),
    })),
    ...corpus.concepts.map((c) => ({
      id: c.id,
      kind: 'concept' as const,
      title: c.title,
      titleNorm: removeDiacritics(c.title),
      domainId: c.domainId,
      route: `/graph?node=${c.id}`,
      snippet: c.summary,
      keywords: removeDiacritics([c.title, ...c.aliases, c.summary].join(' ')),
    })),
    ...corpus.timelines.map((t) => ({
      id: t.id,
      kind: 'timeline' as const,
      title: t.title,
      titleNorm: removeDiacritics(t.title),
      domainId: t.domainId,
      route: `/timelines?id=${t.id}`,
      snippet: t.description,
      keywords: removeDiacritics([t.title, t.eraLabel, t.description, ...t.events.map((e) => e.title)].join(' ')),
    })),
    ...corpus.maps.map((m) => ({
      id: m.id,
      kind: 'map' as const,
      title: m.title,
      titleNorm: removeDiacritics(m.title),
      domainId: m.domainId,
      route: `/maps?id=${m.id}`,
      snippet: m.description,
      keywords: removeDiacritics([m.title, m.category, m.description, ...m.markers.map((k) => k.name)].join(' ')),
    })),
    ...SIMULATION_CATALOG.map((s) => ({
      id: s.id,
      kind: 'simulation' as const,
      title: s.title,
      titleNorm: removeDiacritics(s.title),
      domainId: '',
      route: `/labs/${s.id}`,
      snippet: s.explorationQuestion,
      keywords: removeDiacritics([s.title, s.explorationQuestion, s.modelExplanation, s.category].join(' ')),
    })),
    ...publishedMyths.map((m) => ({
      id: m.id,
      kind: 'myth' as const,
      title: m.claim,
      titleNorm: removeDiacritics(m.claim),
      domainId: m.domainId,
      route: `/myths?id=${m.id}`,
      snippet: m.accurateUnderstanding,
      keywords: removeDiacritics([m.claim, m.shortVerdict, m.whatIsFalse, m.accurateUnderstanding].join(' ')),
    })),
    ...corpus.bigQuestions.map((bq) => ({
      id: bq.id,
      kind: 'big_question' as const,
      title: bq.question,
      titleNorm: removeDiacritics(bq.question),
      domainId: bq.domainIds[0] ?? '',
      route: `/questions?id=${bq.id}`,
      snippet: bq.knownConsensus,
      keywords: removeDiacritics([bq.question, bq.knownConsensus, bq.unknowns].join(' ')),
    })),
  ];

  const whatIfSearchDocs = publishedWhatIf.map((w) => ({
    id: w.id,
    kind: 'what_if' as const,
    title: w.question,
    titleNorm: removeDiacritics(w.question),
    domainId: w.primaryDomainId,
    groupId: w.groupId,
    route: `/what-if/${w.slug}`,
    snippet: w.shortAnswer,
    keywords: removeDiacritics(
      [
        w.question,
        w.hypothesisSummary,
        w.shortAnswer,
        ...w.physicalLaws,
        ...w.tags,
        ...w.aliases,
      ].join(' '),
    ),
  }));

  // Build KnowledgeVerse 2.0/3.0 sharded bundles & search docs
  const v2 = loadV2Data();
  const publishedV2Stories = v2.stories.filter(
    (s) => s.editorialStatus === 'published' && s.verificationStatus === 'verified',
  );
  const assetById = new Map(publishedAssets.map((a) => [a.assetId, a]));
  const videoById = new Map(publishedVideos.map((v) => [v.videoId, v]));
  const toHeroSummary = (assetId?: string) => {
    if (!assetId) return undefined;
    const a = assetById.get(assetId);
    if (!a) return undefined;
    return {
      localPath: a.localPath,
      altVi: a.altVi,
      width: a.dimensions.width,
      height: a.dimensions.height,
    };
  };

  const v2Dir = path.join(outDir, 'v2');
  const v2SummaryList = publishedV2Stories.map((s) => ({
    id: s.id,
    slug: s.slug,
    title: s.title,
    dek: s.dek,
    categoryId: s.categoryId,
    topics: s.topics,
    searchTags: s.searchTags,
    format: s.format,
    edition: s.edition ?? '2.0',
    storytellingMode: s.storytellingMode,
    readingMinutes: s.readingMinutes,
    wordCount: s.wordCount,
    heroAssetId: s.heroAssetId,
    heroAsset: toHeroSummary(s.heroAssetId),
    figureCount: s.blocks.filter((b) => b.type === 'figure').length + (s.heroAssetId ? 1 : 0),
    videoCount: s.blocks.filter((b) => b.type === 'video').length,
    anthologyIds: s.anthologyIds,
    hasSimulation: s.blocks.some((b) => b.type === 'simulation'),
    totalScore: s.review.totalScore,
    updatedAt: s.updatedAt,
    legacyOriginId: s.legacyOriginId,
  }));

  const v2AnthologiesWithCovers = v2.anthologies.map((a) => {
    const asset = a.heroAssetId ? assetById.get(a.heroAssetId) : undefined;
    const cover = toHeroSummary(a.heroAssetId);
    return {
      ...a,
      heroAsset: cover && asset ? {
        ...cover,
        attribution: asset.attribution,
        sourceUrl: asset.sourceUrl,
        license: asset.license,
        licenseUrl: asset.licenseUrl,
        modificationInfo: asset.modificationInfo,
      } : undefined,
    };
  });

  writeJson(path.join(v2Dir, 'index.json'), {
    version: '3.0.0',
    categories: v2.categories,
    stories: v2SummaryList,
    anthologies: v2AnthologiesWithCovers,
  });

  writeJson(path.join(v2Dir, 'anthologies.json'), v2AnthologiesWithCovers);

  for (const cat of v2.categories) {
    const catStories = publishedV2Stories.filter((s) => s.categoryId === cat.id);
    writeJson(path.join(v2Dir, 'categories', `${cat.id}.json`), {
      category: cat,
      stories: catStories,
    });
  }

  const v2SearchDocs = [
    ...publishedV2Stories.map((s) => {
      const proseSnippet = s.blocks
        .filter((b) => b.type === 'paragraph' || b.type === 'callout' || b.type === 'subheading')
        .map((b) => (b as { text: string }).text)
        .join(' ');
      const mediaSnippet = s.blocks
        .map((b) => {
          if (b.type === 'figure') return b.captionVi;
          if (b.type === 'video') {
            const v = videoById.get(b.videoId);
            return `${b.captionVi} ${v?.titleVi ?? ''} ${v?.channel ?? ''}`;
          }
          return '';
        })
        .filter(Boolean)
        .join(' ');
      return {
        id: s.id,
        kind: 'story' as const,
        title: s.title,
        titleNorm: removeDiacritics(s.title),
        domainId: '',
        categoryId: s.categoryId,
        route: `/story/${s.slug}`,
        snippet: s.dek,
        keywords: removeDiacritics(
          [s.title, s.dek, ...s.topics, ...s.searchTags, proseSnippet.slice(0, 900), mediaSnippet].join(' '),
        ),
        exact: buildExactField([s.title, s.dek, ...s.topics, ...s.searchTags]),
      };
    }),
    ...v2.anthologies.map((a) => ({
      id: a.id,
      kind: 'anthology' as const,
      title: a.title,
      titleNorm: removeDiacritics(a.title),
      domainId: '',
      route: `/anthology/${a.slug}`,
      snippet: a.subtitle,
      keywords: removeDiacritics([a.title, a.subtitle, a.editorialIntro].join(' ')),
    })),
  ];

  const searchDocs = [...v2SearchDocs, ...coreSearchDocs, ...whatIfSearchDocs];

  // Emit sharded search index for fast streaming (v2 first) + maintain unified fallback
  const shardPaths: string[] = [];
  if (v2SearchDocs.length > 0) {
    const v2ShardRel = '/content/search/v2-1.json';
    writeJson(path.join(outDir, 'search', 'v2-1.json'), v2SearchDocs);
    shardPaths.push(v2ShardRel);
  }
  const CORE_SHARD_SIZE = 700;
  for (let i = 0; i < coreSearchDocs.length; i += CORE_SHARD_SIZE) {
    const idx = Math.floor(i / CORE_SHARD_SIZE) + 1;
    const rel = `/content/search/core-${idx}.json`;
    writeJson(path.join(outDir, 'search', `core-${idx}.json`), coreSearchDocs.slice(i, i + CORE_SHARD_SIZE));
    shardPaths.push(rel);
  }
  const WI_SHARD_SIZE = 400;
  for (let i = 0; i < whatIfSearchDocs.length; i += WI_SHARD_SIZE) {
    const idx = Math.floor(i / WI_SHARD_SIZE) + 1;
    const rel = `/content/search/what-if-${idx}.json`;
    writeJson(path.join(outDir, 'search', `what-if-${idx}.json`), whatIfSearchDocs.slice(i, i + WI_SHARD_SIZE));
    shardPaths.push(rel);
  }
  writeJson(path.join(outDir, 'search', 'manifest.json'), {
    totalDocs: searchDocs.length,
    shards: shardPaths,
  });
  writeJson(path.join(outDir, 'search-index.json'), searchDocs);

  const stats = computeCanonicalStats(corpus);
  const contentHash = crypto
    .createHash('sha256')
    .update(
      JSON.stringify({
        v2Stories: publishedV2Stories.map((s) => `${s.id}:${s.version}:${s.updatedAt}`),
        v2Anthologies: v2.anthologies.map((a) => `${a.id}:${a.storyIds.length}`),
        lessons: stats.publishedLessons,
        whatIf: stats.whatIfPublished,
        assets: stats.assetsPublished,
        videos: stats.videosAvailable,
        quizzes: stats.totalAllQuizzes,
        simulations: stats.simulationsTotal,
        collections: stats.editorialCollections,
        searchDocs: searchDocs.length,
        whatIfRevs: publishedWhatIf.map((w) => `${w.id}:${w.revision}`),
      }),
    )
    .digest('hex')
    .slice(0, 12);

  const v3FlagshipCount = publishedV2Stories.filter((s) => s.edition === '3.0').length;
  writeJson(path.join(ROOT_DIR, 'public', 'version.json'), {
    appVersion: '3.0.0',
    contentVersion: contentHash,
    builtAt: new Date().toISOString(),
    stats: {
      v2Stories: publishedV2Stories.length,
      v3FlagshipStories: v3FlagshipCount,
      v2Anthologies: v2.anthologies.length,
      v2Categories: v2.categories.length,
      v2BacklogTopics: v2.backlog.items.length,
      lessons: stats.publishedLessons,
      discoveryLessons: stats.publishedDiscoveryLessons,
      deepDives: stats.publishedDeepDives,
      whatIfArticles: stats.whatIfPublished,
      whatIfQuizzes: stats.whatIfQuizzes,
      collections: stats.editorialCollections,
      assets: stats.assetsPublished,
      videos: stats.videosAvailable,
      quizzes: stats.quizzes,
      simulations: stats.simulationsTotal,
    },
  });

  console.log(
    `Built public/content/: ${publishedV2Stories.length} v2 stories across ${v2.categories.length} categories & ${v2.anthologies.length} anthologies + ${publishedLessons.length} v1 lessons + ${publishedWhatIf.length} v1 What If?, ${searchDocs.length} search documents (${shardPaths.length} shards), version ${contentHash}.`,
  );
}

main();
