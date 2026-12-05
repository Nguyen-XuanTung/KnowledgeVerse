import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { loadCorpus, ROOT_DIR } from './lib/contentLoader.ts';
import { computeCanonicalStats } from './lib/corpusStats.ts';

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

  // Filter out draft content from published output
  const publishedLessons = corpus.lessons.filter((l) => l.verificationStatus !== 'draft' && l.verificationStatus !== 'withdrawn');
  const publishedLessonIds = new Set(publishedLessons.map((l) => l.id));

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

  // Build compact search documents across all 7 entity types
  const searchDocs = [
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
  ];

  writeJson(path.join(outDir, 'search-index.json'), searchDocs);

  const stats = computeCanonicalStats(corpus);
  const contentHash = crypto
    .createHash('sha256')
    .update(
      JSON.stringify({
        lessons: stats.publishedLessons,
        assets: stats.assetsPublished,
        videos: stats.videosAvailable,
        quizzes: stats.quizzes,
        simulations: stats.simulationsTotal,
        searchDocs: searchDocs.length,
      }),
    )
    .digest('hex')
    .slice(0, 12);

  writeJson(path.join(ROOT_DIR, 'public', 'version.json'), {
    appVersion: '1.1.0',
    contentVersion: contentHash,
    builtAt: new Date().toISOString(),
    stats: {
      lessons: stats.publishedLessons,
      discoveryLessons: stats.publishedDiscoveryLessons,
      deepDives: stats.publishedDeepDives,
      assets: stats.assetsPublished,
      videos: stats.videosAvailable,
      quizzes: stats.quizzes,
      simulations: stats.simulationsTotal,
    },
  });

  console.log(
    `Built public/content/: ${publishedLessons.length} published lessons across ${corpus.domains.length} domains, ${searchDocs.length} search documents, ${publishedAssets.length} assets (version ${contentHash}).`,
  );
}

main();
