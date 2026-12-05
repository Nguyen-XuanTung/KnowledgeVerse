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
  assetsCorePublished: number;
  assetsNewWhatIf: number;
  assetsReusedInWhatIf: number;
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
  videosCoreAvailable: number;
  videosNewWhatIf: number;
  videosVietnamese: number;
  videosEnglish: number;
  videosEmbeddable: number;
  videosExternalOnly: number;
  videosWithVerifiedCaptions: number;
  videosWithManualViCaptions: number;
  videosWithAutoViCaptions: number;
  videosWithAutoTranslateViOnly: number;
  videosWithNoViCaptions: number;
  simulationsTotal: number;
  simulationsCoreTotal: number;
  simulationsWhatIfTotal: number;
  simulationsQuantitative: number;
  simulationsIllustrative: number;
  // What If? separate accounting
  whatIfGroups: number;
  whatIfPublished: number;
  whatIfDraft: number;
  whatIfCandidatesTotal: number;
  whatIfCandidatesByStatus: Record<string, number>;
  whatIfCompletionByGroup: Record<string, { published: number; candidates: number }>;
  whatIfWithCalculation: number;
  whatIfWithReproducibleCalc: number;
  whatIfWithInteractiveCalculation: number;
  whatIfWithImages: number;
  whatIfWithSvg: number;
  whatIfWithVideos: number;
  whatIfWithSimulations: number;
  whatIfWithQuiz: number;
  whatIfQuizzes: number;
  whatIfClaims: number;
  editorialCollections: number;
  totalPublishedAllArticles: number;
  totalAllQuizzes: number;
}

export function computeCanonicalStats(corpusInput?: LoadedCorpus): CanonicalStats {
  const corpus = corpusInput ?? loadCorpus();
  const publishedLessons = corpus.lessons.filter(
    (l) => l.verificationStatus !== 'draft' && l.verificationStatus !== 'withdrawn',
  );
  const draftLessons = corpus.lessons.filter((l) => l.verificationStatus === 'draft');
  const publishedDeepDives = publishedLessons.filter((l) => l.isDeepDive);
  const publishedDiscoveryLessons = publishedLessons.filter((l) => !l.isDeepDive);

  const publishedWhatIf = corpus.whatIfArticles.filter(
    (w) => w.verificationStatus !== 'draft' && w.verificationStatus !== 'withdrawn',
  );
  const draftWhatIf = corpus.whatIfArticles.filter((w) => w.verificationStatus === 'draft');
  const publishedWhatIfIds = new Set(publishedWhatIf.map((w) => w.id));

  const verificationStatusCounts: Record<string, number> = {};
  for (const l of corpus.lessons) {
    verificationStatusCounts[l.verificationStatus] = (verificationStatusCounts[l.verificationStatus] ?? 0) + 1;
  }
  for (const w of corpus.whatIfArticles) {
    verificationStatusCounts[w.verificationStatus] = (verificationStatusCounts[w.verificationStatus] ?? 0) + 1;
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

  const assetsNewWhatIfList = publishedAssets.filter((a) => a.originScope === 'what_if');
  const assetsNewWhatIf = assetsNewWhatIfList.length;
  const assetsCorePublished = publishedAssets.length - assetsNewWhatIf;
  const whatIfReferencedAssets = new Set<string>();
  for (const w of publishedWhatIf) {
    whatIfReferencedAssets.add(w.heroAssetId);
    w.visualAssetIds.forEach((id) => whatIfReferencedAssets.add(id));
  }
  const assetsReusedInWhatIf = publishedAssets.filter(
    (a) => a.originScope !== 'what_if' && whatIfReferencedAssets.has(a.assetId),
  ).length;

  const photosDir = path.join(ROOT_DIR, 'public', 'media', 'photos');
  const diagramsDir = path.join(ROOT_DIR, 'public', 'media', 'diagrams');
  const whatIfMediaDir = path.join(ROOT_DIR, 'public', 'media', 'what-if');
  const assetFilesOnDiskPhotos = fs.existsSync(photosDir)
    ? fs.readdirSync(photosDir).filter((f) => /\.(jpg|jpeg|png|webp)$/i.test(f)).length
    : 0;
  const assetFilesOnDiskDiagrams =
    (fs.existsSync(diagramsDir) ? fs.readdirSync(diagramsDir).filter((f) => /\.svg$/i.test(f)).length : 0) +
    (fs.existsSync(whatIfMediaDir) ? fs.readdirSync(whatIfMediaDir).filter((f) => /\.svg$/i.test(f)).length : 0);

  const assetLessonLinks =
    publishedLessons.reduce((sum, l) => sum + new Set([l.heroAssetId, ...l.visualAssetIds]).size, 0) +
    publishedWhatIf.reduce((sum, w) => sum + new Set([w.heroAssetId, ...w.visualAssetIds]).size, 0);

  const assetLicenses: Record<string, number> = {};
  for (const a of publishedAssets) {
    assetLicenses[a.license] = (assetLicenses[a.license] ?? 0) + 1;
  }

  const videosAvailable = corpus.videos.filter((v) => v.availabilityStatus === 'available');
  const videosNewWhatIf = videosAvailable.filter((v) => v.originScope === 'what_if').length;
  const videosCoreAvailable = videosAvailable.length - videosNewWhatIf;
  const videosVietnamese = videosAvailable.filter((v) => v.language === 'vi').length;
  const videosEnglish = videosAvailable.filter((v) => v.language === 'en').length;
  const videosEmbeddable = videosAvailable.filter((v) => v.embedStatus === 'embeddable').length;
  const videosExternalOnly = videosAvailable.filter((v) => v.embedStatus === 'external_only').length;
  // Mutually exclusive Vietnamese subtitle buckets derived strictly from vietnameseSubtitleKind
  const videosWithManualViCaptions = videosAvailable.filter((v) => v.vietnameseSubtitleKind === 'manual_vi').length;
  const videosWithAutoViCaptions = videosAvailable.filter((v) => v.vietnameseSubtitleKind === 'auto_vi').length;
  const videosWithAutoTranslateViOnly = videosAvailable.filter(
    (v) => v.vietnameseSubtitleKind === 'auto_translate_only',
  ).length;
  const videosWithNoViCaptions = videosAvailable.filter(
    (v) => (v.vietnameseSubtitleKind ?? 'none') === 'none',
  ).length;
  // Original/source caption verification counted separately from Vietnamese manual subtitles
  const videosWithVerifiedCaptions = videosAvailable.filter(
    (v) => v.captionAvailability === 'verified_captions',
  ).length;

  const simulationsWhatIfTotal = SIMULATION_CATALOG.filter((s) => s.originScope === 'what_if').length;
  const simulationsCoreTotal = SIMULATION_CATALOG.length - simulationsWhatIfTotal;
  const simulationsQuantitative = SIMULATION_CATALOG.filter((s) => s.modelType === 'quantitative').length;
  const simulationsIllustrative = SIMULATION_CATALOG.filter((s) => s.modelType === 'illustrative_model').length;

  const whatIfCandidatesByStatus: Record<string, number> = {};
  const whatIfCompletionByGroup: Record<string, { published: number; candidates: number }> = {};
  for (const grp of corpus.whatIfGroups) {
    whatIfCompletionByGroup[grp.id] = { published: 0, candidates: 0 };
  }
  for (const w of publishedWhatIf) {
    const slot = whatIfCompletionByGroup[w.groupId];
    if (slot) slot.published += 1;
  }
  for (const c of corpus.whatIfCandidates) {
    whatIfCandidatesByStatus[c.status] = (whatIfCandidatesByStatus[c.status] ?? 0) + 1;
    const slot = whatIfCompletionByGroup[c.groupId];
    if (slot) slot.candidates += 1;
  }

  const assetById = new Map(publishedAssets.map((a) => [a.assetId, a]));
  const quizLessonIds = new Set(corpus.whatIfQuizzes.map((q) => q.lessonId));
  const whatIfWithCalculation = publishedWhatIf.filter((w) => Boolean(w.calculationBlock)).length;
  const whatIfWithReproducibleCalc = publishedWhatIf.filter(
    (w) => Boolean(w.calculationBlock && w.calculationBlock.steps.length > 0),
  ).length;
  const whatIfWithInteractiveCalculation = publishedWhatIf.filter(
    (w) => Boolean(w.calculationBlock?.computePreset && w.calculationBlock.interactiveInputs?.length),
  ).length;
  const whatIfWithImages = publishedWhatIf.filter(
    (w) => new Set([w.heroAssetId, ...w.visualAssetIds]).size > 0,
  ).length;
  const whatIfWithSvg = publishedWhatIf.filter((w) =>
    [w.heroAssetId, ...w.visualAssetIds].some((id) => assetById.get(id)?.localPath.endsWith('.svg')),
  ).length;
  const whatIfWithVideos = publishedWhatIf.filter((w) => w.videoIds.length > 0).length;
  const whatIfWithSimulations = publishedWhatIf.filter((w) => Boolean(w.simulationId)).length;
  const whatIfWithQuiz = publishedWhatIf.filter((w) => quizLessonIds.has(w.id)).length;
  const whatIfQuizzes = corpus.whatIfQuizzes.filter((q) => publishedWhatIfIds.has(q.lessonId)).length;
  const whatIfClaims = corpus.claims.filter((c) => c.lessonId.startsWith('wi-')).length;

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
    assetsCorePublished,
    assetsNewWhatIf,
    assetsReusedInWhatIf,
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
    videosCoreAvailable,
    videosNewWhatIf,
    videosVietnamese,
    videosEnglish,
    videosEmbeddable,
    videosExternalOnly,
    videosWithVerifiedCaptions,
    videosWithManualViCaptions,
    videosWithAutoViCaptions,
    videosWithAutoTranslateViOnly,
    videosWithNoViCaptions,
    simulationsTotal: SIMULATION_CATALOG.length,
    simulationsCoreTotal,
    simulationsWhatIfTotal,
    simulationsQuantitative,
    simulationsIllustrative,
    whatIfGroups: corpus.whatIfGroups.length,
    whatIfPublished: publishedWhatIf.length,
    whatIfDraft: draftWhatIf.length,
    whatIfCandidatesTotal: corpus.whatIfCandidates.length,
    whatIfCandidatesByStatus,
    whatIfCompletionByGroup,
    whatIfWithCalculation,
    whatIfWithReproducibleCalc,
    whatIfWithInteractiveCalculation,
    whatIfWithImages,
    whatIfWithSvg,
    whatIfWithVideos,
    whatIfWithSimulations,
    whatIfWithQuiz,
    whatIfQuizzes,
    whatIfClaims,
    editorialCollections: corpus.editorialCollections.length,
    totalPublishedAllArticles: publishedLessons.length + publishedWhatIf.length,
    totalAllQuizzes: corpus.quizzes.length + whatIfQuizzes,
  };
}
