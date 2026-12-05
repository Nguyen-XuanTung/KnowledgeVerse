import fs from 'node:fs';
import path from 'node:path';
import { SIMULATION_CATALOG } from '../../src/simulations/catalog.ts';
import { loadCorpus, ROOT_DIR, type LoadedCorpus } from './contentLoader.ts';

export interface CanonicalStats {
  domains: number;
  branches: number;
  paths: number;
  concepts: number;
  edges: number;
  publishedLessons: number;
  publishedDiscoveryLessons: number;
  publishedDeepDives: number;
  draftLessons: number;
  quizzes: number;
  myths: number;
  bigQuestions: number;
  timelines: number;
  maps: number;
  sources: number;
  claims: number;
  verificationStatusCounts: Record<string, number>;
  humanReviewedCount: number;
  assetsTotal: number;
  assetsPublished: number;
  assetsPhotoRaster: number;
  assetsDiagramRaster: number;
  assetsSvgVector: number;
  assetsSemanticallyAudited: number;
  assetFilesOnDiskPhotos: number;
  assetFilesOnDiskDiagrams: number;
  assetLessonLinks: number;
  assetLicenses: Record<string, number>;
  videosTotal: number;
  videosAvailable: number;
  videosVietnamese: number;
  videosEnglish: number;
  videosEmbeddable: number;
  videosExternalOnly: number;
  videosWithVerifiedCaptions: number;
  videosWithManualViCaptions: number;
  videosWithAutoViCaptions: number;
  videosWithAutoTranslateViOnly: number;
  simulationsTotal: number;
  simulationsQuantitative: number;
  simulationsIllustrative: number;
}

export function computeCanonicalStats(corpusInput?: LoadedCorpus): CanonicalStats {
  const corpus = corpusInput ?? loadCorpus();
  const publishedLessons = corpus.lessons.filter(
    (l) => l.verificationStatus !== 'draft' && l.verificationStatus !== 'withdrawn',
  );
  const draftLessons = corpus.lessons.filter((l) => l.verificationStatus === 'draft');
  const publishedDeepDives = publishedLessons.filter((l) => l.isDeepDive);
  const publishedDiscoveryLessons = publishedLessons.filter((l) => !l.isDeepDive);

  const verificationStatusCounts: Record<string, number> = {};
  for (const l of corpus.lessons) {
    verificationStatusCounts[l.verificationStatus] = (verificationStatusCounts[l.verificationStatus] ?? 0) + 1;
  }

  const publishedAssets = corpus.assets.filter(
    (a) => a.reviewStatus !== 'draft' && a.commercialReuseStatus !== 'excluded_nc',
  );
  const isSvgAsset = (a: (typeof corpus.assets)[number]) => a.localPath.toLowerCase().endsWith('.svg');
  const assetsSvgVector = publishedAssets.filter((a) => isSvgAsset(a)).length;
  const assetsDiagramRaster = publishedAssets.filter(
    (a) => !isSvgAsset(a) && a.mediaKind === 'diagram_raster',
  ).length;
  const assetsPhotoRaster = publishedAssets.filter(
    (a) => !isSvgAsset(a) && a.mediaKind !== 'diagram_raster',
  ).length;
  const assetsSemanticallyAudited = publishedAssets.filter(
    (a) => a.semanticAuditStatus === 'verified_semantic',
  ).length;

  const photosDir = path.join(ROOT_DIR, 'public', 'media', 'photos');
  const diagramsDir = path.join(ROOT_DIR, 'public', 'media', 'diagrams');
  const assetFilesOnDiskPhotos = fs.existsSync(photosDir)
    ? fs.readdirSync(photosDir).filter((f) => /\.(jpg|jpeg|png|webp)$/i.test(f)).length
    : 0;
  const assetFilesOnDiskDiagrams = fs.existsSync(diagramsDir)
    ? fs.readdirSync(diagramsDir).filter((f) => /\.svg$/i.test(f)).length
    : 0;

  const assetLessonLinks = publishedLessons.reduce(
    (sum, l) => sum + new Set([l.heroAssetId, ...l.visualAssetIds]).size,
    0,
  );
  const assetLicenses: Record<string, number> = {};
  for (const a of publishedAssets) {
    assetLicenses[a.license] = (assetLicenses[a.license] ?? 0) + 1;
  }

  const videosAvailable = corpus.videos.filter((v) => v.availabilityStatus === 'available');
  const videosVietnamese = videosAvailable.filter((v) => v.language === 'vi').length;
  const videosEnglish = videosAvailable.filter((v) => v.language === 'en').length;
  const videosEmbeddable = videosAvailable.filter((v) => v.embedStatus === 'embeddable').length;
  const videosExternalOnly = videosAvailable.filter((v) => v.embedStatus === 'external_only').length;
  const videosWithManualViCaptions = videosAvailable.filter(
    (v) => v.vietnameseSubtitleKind === 'manual_vi' || v.captionAvailability === 'verified_captions',
  ).length;
  const videosWithAutoViCaptions = videosAvailable.filter(
    (v) => v.vietnameseSubtitleKind === 'auto_vi' || v.captionAvailability === 'auto_captions',
  ).length;
  const videosWithAutoTranslateViOnly = videosAvailable.filter(
    (v) => v.vietnameseSubtitleKind === 'auto_translate_only' || v.captionAvailability === 'auto_translated',
  ).length;
  const videosWithVerifiedCaptions = videosWithManualViCaptions;

  const simulationsQuantitative = SIMULATION_CATALOG.filter((s) => s.modelType === 'quantitative').length;
  const simulationsIllustrative = SIMULATION_CATALOG.filter((s) => s.modelType === 'illustrative_model').length;

  return {
    domains: corpus.domains.length,
    branches: corpus.branches.length,
    paths: corpus.paths.length,
    concepts: corpus.concepts.length,
    edges: corpus.edges.length,
    publishedLessons: publishedLessons.length,
    publishedDiscoveryLessons: publishedDiscoveryLessons.length,
    publishedDeepDives: publishedDeepDives.length,
    draftLessons: draftLessons.length,
    quizzes: corpus.quizzes.length,
    myths: corpus.myths.length,
    bigQuestions: corpus.bigQuestions.length,
    timelines: corpus.timelines.length,
    maps: corpus.maps.length,
    sources: corpus.sources.length,
    claims: corpus.claims.length,
    verificationStatusCounts,
    humanReviewedCount: verificationStatusCounts.human_reviewed ?? 0,
    assetsTotal: corpus.assets.length,
    assetsPublished: publishedAssets.length,
    assetsPhotoRaster,
    assetsDiagramRaster,
    assetsSvgVector,
    assetsSemanticallyAudited,
    assetFilesOnDiskPhotos,
    assetFilesOnDiskDiagrams,
    assetLessonLinks,
    assetLicenses,
    videosTotal: corpus.videos.length,
    videosAvailable: videosAvailable.length,
    videosVietnamese,
    videosEnglish,
    videosEmbeddable,
    videosExternalOnly,
    videosWithVerifiedCaptions,
    videosWithManualViCaptions,
    videosWithAutoViCaptions,
    videosWithAutoTranslateViOnly,
    simulationsTotal: SIMULATION_CATALOG.length,
    simulationsQuantitative,
    simulationsIllustrative,
  };
}
