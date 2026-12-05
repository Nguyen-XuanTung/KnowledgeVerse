import { loadCorpus } from './lib/contentLoader.ts';

function buildShingles(text: string, n = 4): Set<string> {
  const normalized = text
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  const words = normalized.split(' ').filter(Boolean);
  const shingles = new Set<string>();
  if (words.length < n) {
    shingles.add(words.join(' '));
    return shingles;
  }
  for (let i = 0; i <= words.length - n; i++) {
    shingles.add(words.slice(i, i + n).join(' '));
  }
  return shingles;
}

function jaccard(a: Set<string>, b: Set<string>): number {
  if (a.size === 0 || b.size === 0) return 0;
  let intersection = 0;
  for (const item of a) {
    if (b.has(item)) intersection++;
  }
  return intersection / (a.size + b.size - intersection);
}

function main() {
  const corpus = loadCorpus();
  const threshold = 0.32;
  const layerDupThreshold = 0.45;
  const duplicates: Array<{ a: string; b: string; score: number }> = [];
  const layerDuplicates: Array<{ lessonId: string; pair: string; score: number }> = [];

  const lessonShingles = corpus.lessons.map((lesson) => ({
    id: lesson.id,
    title: lesson.title,
    shingles: buildShingles(
      [
        lesson.quickSummary,
        lesson.exploreSections.context,
        lesson.exploreSections.explanation,
        lesson.exploreSections.mechanism,
      ].join(' '),
    ),
  }));

  for (const lesson of corpus.lessons) {
    const qS = buildShingles(lesson.quickSummary);
    const eS = buildShingles(lesson.exploreSections.explanation);
    const dS = buildShingles(lesson.deepLayer.detailedMechanism);
    const qe = jaccard(qS, eS);
    const ed = jaccard(eS, dS);
    if (qe >= layerDupThreshold) {
      layerDuplicates.push({ lessonId: lesson.id, pair: 'quickSummary <-> explanation', score: Number(qe.toFixed(3)) });
    }
    if (ed >= layerDupThreshold) {
      layerDuplicates.push({ lessonId: lesson.id, pair: 'explanation <-> detailedMechanism', score: Number(ed.toFixed(3)) });
    }
  }

  for (let i = 0; i < lessonShingles.length; i++) {
    for (let j = i + 1; j < lessonShingles.length; j++) {
      const a = lessonShingles[i]!;
      const b = lessonShingles[j]!;
      const sim = jaccard(a.shingles, b.shingles);
      if (sim >= threshold) {
        duplicates.push({ a: a.id, b: b.id, score: Number(sim.toFixed(3)) });
      }
    }
  }

  // What If? uniqueness check (cross-article & cross-layer)
  const whatIfShingles = corpus.whatIfArticles.map((w) => ({
    id: w.id,
    shingles: buildShingles(
      [w.quickLayer, w.exploreLayer.intuition, w.exploreLayer.mechanism, w.exploreLayer.consequences].join(' '),
    ),
  }));
  for (const w of corpus.whatIfArticles) {
    const qS = buildShingles(w.quickLayer);
    const eS = buildShingles(w.exploreLayer.mechanism);
    const dS = buildShingles(w.deepLayer.modelAndDerivations);
    const qe = jaccard(qS, eS);
    const ed = jaccard(eS, dS);
    if (qe >= layerDupThreshold) {
      layerDuplicates.push({ lessonId: w.id, pair: 'quickLayer <-> mechanism', score: Number(qe.toFixed(3)) });
    }
    if (ed >= layerDupThreshold) {
      layerDuplicates.push({ lessonId: w.id, pair: 'mechanism <-> modelAndDerivations', score: Number(ed.toFixed(3)) });
    }
  }
  for (let i = 0; i < whatIfShingles.length; i++) {
    for (let j = i + 1; j < whatIfShingles.length; j++) {
      const a = whatIfShingles[i]!;
      const b = whatIfShingles[j]!;
      const sim = jaccard(a.shingles, b.shingles);
      if (sim >= threshold) {
        duplicates.push({ a: a.id, b: b.id, score: Number(sim.toFixed(3)) });
      }
    }
  }

  // Check near-duplicate perceptual hashes on photographic assets
  const photoHashes = new Map<string, string>();
  const duplicateAssets: string[] = [];
  for (const asset of corpus.assets) {
    if (asset.mediaKind === 'diagram_svg' || asset.mediaKind === 'chart_svg') continue;
    const existing = photoHashes.get(asset.perceptualHash);
    if (existing) {
      duplicateAssets.push(`${asset.assetId} shares perceptualHash with ${existing}`);
    } else {
      photoHashes.set(asset.perceptualHash, asset.assetId);
    }
  }

  if (duplicates.length > 0 || layerDuplicates.length > 0 || duplicateAssets.length > 0) {
    console.error(
      `Uniqueness validation failed: ${duplicates.length} cross-lesson pairs, ${layerDuplicates.length} within-lesson layer overlaps, ${duplicateAssets.length} asset collisions`,
    );
    for (const d of duplicates.slice(0, 30)) {
      console.error(`  - Lessons ${d.a} <-> ${d.b} similarity=${d.score}`);
    }
    for (const ld of layerDuplicates.slice(0, 20)) {
      console.error(`  - Within ${ld.lessonId} (${ld.pair}) similarity=${ld.score}`);
    }
    for (const a of duplicateAssets.slice(0, 20)) {
      console.error(`  - Asset collision: ${a}`);
    }
    process.exit(1);
  }

  console.log(`Uniqueness validation passed across ${lessonShingles.length} lessons and ${corpus.assets.length} assets.`);
}

main();
