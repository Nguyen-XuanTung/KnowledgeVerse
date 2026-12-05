import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { findConceptualPath } from '../src/domain/graph/knowledgeGraph.ts';
import { buildDailyDiscoverySession, type LessonSummary } from '../src/domain/recommendation/discoveryEngine.ts';
import { KnowledgeSearchIndex, type SearchDocument } from '../src/domain/search/searchEngine.ts';
import { getDefaultParams, runSimulation, SIMULATION_CATALOG } from '../src/simulations/catalog.ts';
import { loadCorpus, ROOT_DIR } from './lib/contentLoader.ts';

interface SearchEvalCase {
  query: string;
  expectedKeywords: string[];
}

const EVAL_QUERIES: SearchEvalCase[] = [
  { query: 'ho den', expectedKeywords: ['ho den', 'black hole', 'm87'] },
  { query: 'hố đen', expectedKeywords: ['ho den', 'black hole'] },
  { query: 'black hole', expectedKeywords: ['ho den', 'black hole'] },
  { query: 'su gian no thoi gian', expectedKeywords: ['thoi gian', 'tuong doi', 'lorentz'] },
  { query: 'time dilation', expectedKeywords: ['thoi gian', 'tuong doi'] },
  { query: 'tai sao bau troi co mau xanh', expectedKeywords: ['bau troi', 'rayleigh'] },
  { query: 'in nhieu tien lam phat', expectedKeywords: ['tien', 'lam phat', 'suc mua'] },
  { query: 'kim tu thap ai cap', expectedKeywords: ['kim tu thap', 'ai cap', 'giza'] },
  { query: '23 nguoi trung sinh nhat', expectedKeywords: ['sinh nhat', '23', 'xac suat'] },
  { query: 'internet hoat dong', expectedKeywords: ['internet', 'tcp', 'dns'] },
  { query: 'hoang sa truong sa', expectedKeywords: ['viet nam', 'hoang sa', 'truong sa'] },
  { query: 'mang no ron ai', expectedKeywords: ['no ron', 'ai', 'gradient'] },
  { query: 'nhay cung luc', expectedKeywords: ['nhay', 'khoi tam', 'trai dat'] },
  { query: 'mat trang bien mat', expectedKeywords: ['mat trang', 'thuy trieu', 'truc'] },
  { query: 'cao 10 met binh phuong lap phuong', expectedKeywords: ['10 met', 'binh phuong', 'lap phuong'] },
];

function percentile(values: number[], p: number): number {
  if (values.length === 0) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const idx = Math.min(sorted.length - 1, Math.floor((p / 100) * sorted.length));
  return sorted[idx]!;
}

function buildBarChartSvg(title: string, items: Array<{ label: string; value: number; unit: string }>): string {
  const maxVal = Math.max(1e-6, ...items.map((i) => i.value));
  const h = 70 + items.length * 42;
  const rows = items
    .map((item, idx) => {
      const y = 55 + idx * 42;
      const w = Math.max(4, (item.value / maxVal) * 340);
      return `
        <text x="16" y="${y + 16}" font-size="12" fill="#111827" font-family="sans-serif">${item.label}</text>
        <rect x="230" y="${y + 2}" width="${w.toFixed(1)}" height="20" rx="4" fill="#1D4ED8"/>
        <text x="${(238 + w).toFixed(1)}" y="${y + 16}" font-size="12" fill="#334155" font-family="sans-serif">${item.value.toFixed(2)} ${item.unit}</text>
      `;
    })
    .join('\n');

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 680 ${h}" width="680" height="${h}" role="img" aria-label="${title}">
  <rect width="680" height="${h}" fill="#FFFFFF" stroke="#E4E7EC"/>
  <text x="16" y="30" font-size="15" font-weight="700" fill="#111827" font-family="sans-serif">${title}</text>
  ${rows}
</svg>\n`;
}

function main() {
  const corpus = loadCorpus();
  const searchDocsPath = path.join(ROOT_DIR, 'public', 'content', 'search-index.json');
  const searchDocs = fs.existsSync(searchDocsPath)
    ? (JSON.parse(fs.readFileSync(searchDocsPath, 'utf8')) as SearchDocument[])
    : [];

  // 1. Search Benchmark
  const tBuild0 = performance.now();
  const index = new KnowledgeSearchIndex(searchDocs);
  const indexBuildMs = performance.now() - tBuild0;

  const searchLatencies: number[] = [];
  let hitsAt5 = 0;
  let mrrSum = 0;

  for (const tc of EVAL_QUERIES) {
    const t0 = performance.now();
    const res = index.search(tc.query, { limit: 10 });
    searchLatencies.push(performance.now() - t0);

    const top5 = res.slice(0, 5);
    const hitIdx = top5.findIndex((r) => {
      const hay = `${r.doc.titleNorm} ${r.doc.keywords}`;
      return tc.expectedKeywords.some((kw) => hay.includes(kw));
    });
    if (hitIdx !== -1) {
      hitsAt5++;
      mrrSum += 1 / (hitIdx + 1);
    }
  }

  // 2. Recommendation Benchmark
  const lessonSummaries: LessonSummary[] = corpus.lessons.map((l) => ({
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
  }));

  const tRec0 = performance.now();
  const session = buildDailyDiscoverySession({
    lessons: lessonSummaries,
    domains: corpus.domains,
    progress: [],
    preferences: {
      theme: 'light',
      fontSize: 'md',
      srsEnabled: true,
      dailyMinutes: 15,
      preferredDomainIds: [],
      mutedTopicIds: [],
      boostedTopicIds: [],
      updatedAt: new Date().toISOString(),
    },
    dueReviewCount: 0,
    dateKey: '2026-12-04',
  });
  const recommendationMs = performance.now() - tRec0;

  // 3. Knowledge Graph Pathfinder Benchmark
  const tGraph0 = performance.now();
  const cStart = corpus.concepts[0]?.id ?? '';
  const cEnd = corpus.concepts[Math.min(corpus.concepts.length - 1, 20)]?.id ?? '';
  const graphPath = cStart && cEnd ? findConceptualPath(cStart, cEnd, corpus.concepts, corpus.edges) : [];
  const graphPathMs = performance.now() - tGraph0;

  // 4. Simulation Engine Benchmark (all 90 labs x 20 frames)
  const simTimes: number[] = [];
  for (const spec of SIMULATION_CATALOG) {
    const defaults = getDefaultParams(spec);
    const t0 = performance.now();
    for (let f = 0; f < 20; f++) {
      runSimulation(spec.id, defaults, f * 0.1, f);
    }
    simTimes.push((performance.now() - t0) / 20);
  }

  // 5. Bundle & Static Assets Budget
  let distFileCount = 0;
  let totalDistBytes = 0;
  let initialJsGzipBytes = 0;
  const distClient = path.join(ROOT_DIR, 'dist', 'client');
  if (fs.existsSync(distClient)) {
    const walk = (dir: string) => {
      for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
        const p = path.join(dir, e.name);
        if (e.isDirectory()) walk(p);
        else {
          distFileCount++;
          const st = fs.statSync(p);
          totalDistBytes += st.size;
          if (p.includes(`${path.sep}assets${path.sep}index-`) && p.endsWith('.js')) {
            initialJsGzipBytes = zlib.gzipSync(fs.readFileSync(p)).byteLength;
          }
        }
      }
    };
    walk(distClient);
  }

  const results = {
    measuredAt: new Date().toISOString(),
    environment: `Node ${process.version}, ${process.platform} ${process.arch}`,
    search: {
      documentCount: searchDocs.length,
      indexBuildMs: Number(indexBuildMs.toFixed(2)),
      queryCount: EVAL_QUERIES.length,
      recallAt5: Number((hitsAt5 / EVAL_QUERIES.length).toFixed(3)),
      mrr: Number((mrrSum / EVAL_QUERIES.length).toFixed(3)),
      latencyP50Ms: Number(percentile(searchLatencies, 50).toFixed(3)),
      latencyP95Ms: Number(percentile(searchLatencies, 95).toFixed(3)),
    },
    recommendation: {
      lessonPoolSize: lessonSummaries.length,
      sessionItems: session.items.length,
      latencyMs: Number(recommendationMs.toFixed(3)),
    },
    knowledgeGraph: {
      concepts: corpus.concepts.length,
      edges: corpus.edges.length,
      samplePathHops: graphPath.length,
      pathfindMs: Number(graphPathMs.toFixed(3)),
    },
    simulations: {
      count: SIMULATION_CATALOG.length,
      avgFrameMs: Number((simTimes.reduce((a, b) => a + b, 0) / simTimes.length).toFixed(4)),
      maxFrameMs: Number(Math.max(...simTimes).toFixed(4)),
    },
    bundle: {
      distFileCount,
      totalDistMb: Number((totalDistBytes / (1024 * 1024)).toFixed(2)),
      initialIndexJsGzipKb: Number((initialJsGzipBytes / 1024).toFixed(2)),
    },
  };

  const benchDir = path.join(ROOT_DIR, 'docs', 'benchmarks');
  fs.mkdirSync(benchDir, { recursive: true });
  fs.writeFileSync(path.join(benchDir, 'benchmark-results.json'), JSON.stringify(results, null, 2) + '\n', 'utf8');

  const chartSvg = buildBarChartSvg('KnowledgeVerse Runtime Latency Benchmarks (Local Measured)', [
    { label: 'Search Index Build', value: results.search.indexBuildMs, unit: 'ms' },
    { label: 'Search Query (p95)', value: results.search.latencyP95Ms, unit: 'ms' },
    { label: 'Daily Discovery Session', value: results.recommendation.latencyMs, unit: 'ms' },
    { label: 'Graph Pathfinder', value: results.knowledgeGraph.pathfindMs, unit: 'ms' },
    { label: 'Simulation Frame (max)', value: results.simulations.maxFrameMs, unit: 'ms' },
  ]);
  fs.writeFileSync(path.join(benchDir, 'latency-benchmark.svg'), chartSvg, 'utf8');

  console.log('Benchmarks completed:', JSON.stringify(results, null, 2));
}

main();
