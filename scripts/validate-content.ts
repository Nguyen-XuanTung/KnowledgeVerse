import fs from 'node:fs';
import path from 'node:path';
import {
  AssetRecordSchema,
  BigQuestionSchema,
  BranchSchema,
  ClaimRecordSchema,
  ConceptEdgeSchema,
  ConceptNodeSchema,
  DomainSchema,
  LearningPathSchema,
  LessonSchema,
  LicenseRecordSchema,
  MythFactSchema,
  QuizQuestionSchema,
  SourceRecordSchema,
  ThematicMapSchema,
  TimelineSchema,
  VideoRecordSchema,
  WhatIfArticleSchema,
  WhatIfCandidateSchema,
  WhatIfGroupSchema,
  EditorialCollectionSchema,
} from '../src/domain/schemas/index.ts';
import { loadCorpus, ROOT_DIR } from './lib/contentLoader.ts';
import { computeCanonicalStats } from './lib/corpusStats.ts';

function detectPrerequisiteCycle(
  edges: Array<{ source: string; target: string; relation: string }>,
): string[] | null {
  const adj = new Map<string, string[]>();
  for (const edge of edges) {
    if (edge.relation !== 'prerequisite') continue;
    const list = adj.get(edge.source) ?? [];
    list.push(edge.target);
    adj.set(edge.source, list);
  }

  const state = new Map<string, 0 | 1 | 2>();
  const stack: string[] = [];

  function dfs(node: string): string[] | null {
    state.set(node, 1);
    stack.push(node);
    for (const next of adj.get(node) ?? []) {
      const nextState = state.get(next) ?? 0;
      if (nextState === 1) {
        const idx = stack.indexOf(next);
        return [...stack.slice(idx), next];
      }
      if (nextState === 0) {
        const cycle = dfs(next);
        if (cycle) return cycle;
      }
    }
    stack.pop();
    state.set(node, 2);
    return null;
  }

  for (const key of adj.keys()) {
    if ((state.get(key) ?? 0) === 0) {
      const cycle = dfs(key);
      if (cycle) return cycle;
    }
  }
  return null;
}

function main() {
  const corpus = loadCorpus();
  const errors: string[] = [];

  const validateArray = <T>(
    label: string,
    items: T[],
    schema: { safeParse: (v: unknown) => { success: boolean; error?: { issues: Array<{ path: PropertyKey[]; message: string }> } } },
    getId: (item: T) => string,
  ) => {
    const seen = new Set<string>();
    items.forEach((item, index) => {
      const res = schema.safeParse(item);
      const id = getId(item);
      if (!res.success && res.error) {
        for (const issue of res.error.issues) {
          errors.push(`[${label}:${id || index}] ${issue.path.map(String).join('.')}: ${issue.message}`);
        }
      }
      if (id) {
        if (seen.has(id)) errors.push(`[${label}] Duplicate ID: ${id}`);
        seen.add(id);
      }
    });
    return seen;
  };

  const domainIds = validateArray('domain', corpus.domains, DomainSchema, (d) => d.id);
  const branchIds = validateArray('branch', corpus.branches, BranchSchema, (b) => b.id);
  const conceptIds = validateArray('concept', corpus.concepts, ConceptNodeSchema, (c) => c.id);
  validateArray('edge', corpus.edges, ConceptEdgeSchema, (e) => e.id);
  validateArray('path', corpus.paths, LearningPathSchema, (p) => p.id);
  const sourceIds = validateArray('source', corpus.sources, SourceRecordSchema, (s) => s.sourceId);
  const claimIds = validateArray('claim', corpus.claims, ClaimRecordSchema, (c) => c.claimId);
  validateArray('license', corpus.licenses, LicenseRecordSchema, (l) => l.licenseId);
  const assetIds = validateArray('asset', corpus.assets, AssetRecordSchema, (a) => a.assetId);
  const videoIds = validateArray('video', corpus.videos, VideoRecordSchema, (v) => v.videoId);
  const lessonIds = validateArray('lesson', corpus.lessons, LessonSchema, (l) => l.id);
  const whatIfGroupIds = validateArray('whatIfGroup', corpus.whatIfGroups, WhatIfGroupSchema, (g) => g.id);
  const whatIfIds = validateArray('whatIfArticle', corpus.whatIfArticles, WhatIfArticleSchema, (w) => w.id);
  validateArray('whatIfCandidate', corpus.whatIfCandidates, WhatIfCandidateSchema, (c) => c.candidateId);
  validateArray('editorialCollection', corpus.editorialCollections, EditorialCollectionSchema, (c) => c.id);
  validateArray('quiz', [...corpus.quizzes, ...corpus.whatIfQuizzes], QuizQuestionSchema, (q) => q.id);
  validateArray('myth', corpus.myths, MythFactSchema, (m) => m.id);
  validateArray('bigQuestion', corpus.bigQuestions, BigQuestionSchema, (q) => q.id);
  validateArray('timeline', corpus.timelines, TimelineSchema, (t) => t.id);
  validateArray('map', corpus.maps, ThematicMapSchema, (m) => m.id);

  // Referential integrity
  for (const branch of corpus.branches) {
    if (!domainIds.has(branch.domainId)) {
      errors.push(`[branch:${branch.id}] Unknown domainId ${branch.domainId}`);
    }
  }
  for (const edge of corpus.edges) {
    if (!conceptIds.has(edge.source)) errors.push(`[edge:${edge.id}] Missing source concept ${edge.source}`);
    if (!conceptIds.has(edge.target)) errors.push(`[edge:${edge.id}] Missing target concept ${edge.target}`);
  }
  const cycle = detectPrerequisiteCycle(corpus.edges);
  if (cycle) {
    errors.push(`[graph] Prerequisite cycle detected: ${cycle.join(' -> ')}`);
  }

  for (const asset of corpus.assets) {
    if (asset.reviewStatus !== 'draft' && (asset.commercialReuseStatus === 'excluded_nc' || asset.license === 'non_commercial' || asset.license === 'unknown')) {
      errors.push(`[asset:${asset.assetId}] Published asset cannot use NC or unknown license`);
    }
    const isSvgPath = asset.localPath.toLowerCase().endsWith('.svg');
    const isSvgKind =
      asset.mediaKind === 'diagram_svg' ||
      asset.mediaKind === 'chart_svg' ||
      asset.mediaKind === 'comic_svg' ||
      asset.mediaKind === 'infographic_svg';
    if (!isSvgPath && isSvgKind) {
      errors.push(`[asset:${asset.assetId}] Raster asset (${asset.localPath}) must not use *_svg mediaKind (${asset.mediaKind})`);
    }
    if (isSvgPath && !isSvgKind && asset.mediaKind !== 'map_graphic') {
      errors.push(`[asset:${asset.assetId}] SVG asset (${asset.localPath}) must use diagram_svg, chart_svg, comic_svg, infographic_svg, or map_graphic`);
    }
  }

  for (const claim of corpus.claims) {
    if (!sourceIds.has(claim.sourceId)) errors.push(`[claim:${claim.claimId}] Unknown sourceId ${claim.sourceId}`);
    if (claim.verificationStatus === 'human_reviewed') {
      errors.push(`[claim:${claim.claimId}] Automated pipeline must not mark human_reviewed without human review`);
    }
    if (claim.locator.trim().length < 8) {
      errors.push(`[claim:${claim.claimId}] Claim locator is too vague ("${claim.locator}")`);
    }
    if (claim.limitationNote.trim().length < 10) {
      errors.push(`[claim:${claim.claimId}] Claim limitationNote is too brief`);
    }
  }

  for (const source of corpus.sources) {
    try {
      const u = new URL(source.url);
      if (u.pathname === '/' || u.pathname === '') {
        errors.push(`[source:${source.sourceId}] Bare homepage URL (${source.url}) is disallowed; link specific section, textbook, dataset, or fact-sheet`);
      }
    } catch {
      errors.push(`[source:${source.sourceId}] Invalid URL (${source.url})`);
    }
  }

  for (const lesson of corpus.lessons) {
    if (!domainIds.has(lesson.domainId)) errors.push(`[lesson:${lesson.id}] Unknown domainId ${lesson.domainId}`);
    if (!branchIds.has(lesson.branchId)) errors.push(`[lesson:${lesson.id}] Unknown branchId ${lesson.branchId}`);
    if (!assetIds.has(lesson.heroAssetId)) errors.push(`[lesson:${lesson.id}] Unknown heroAssetId ${lesson.heroAssetId}`);
    for (const aid of lesson.visualAssetIds) {
      if (!assetIds.has(aid)) errors.push(`[lesson:${lesson.id}] Unknown visualAssetId ${aid}`);
    }
    for (const vid of lesson.videoIds) {
      if (!videoIds.has(vid)) errors.push(`[lesson:${lesson.id}] Unknown videoId ${vid}`);
    }
    for (const sid of lesson.sourceIds) {
      if (!sourceIds.has(sid)) errors.push(`[lesson:${lesson.id}] Unknown sourceId ${sid}`);
    }
    for (const cid of lesson.claimIds) {
      if (!claimIds.has(cid)) errors.push(`[lesson:${lesson.id}] Unknown claimId ${cid}`);
    }
    for (const rid of lesson.relatedLessonIds) {
      if (!lessonIds.has(rid)) errors.push(`[lesson:${lesson.id}] Unknown relatedLessonId ${rid}`);
    }
    if (['dom-06', 'dom-07', 'dom-08', 'dom-17'].includes(lesson.domainId) && !lesson.cautionNotice) {
      errors.push(`[lesson:${lesson.id}] Sensitive domain ${lesson.domainId} requires an explicit cautionNotice`);
    }
  }

  for (const pathItem of corpus.paths) {
    if (!domainIds.has(pathItem.domainId)) errors.push(`[path:${pathItem.id}] Unknown domainId ${pathItem.domainId}`);
    for (const lid of pathItem.lessonIds) {
      if (!lessonIds.has(lid)) errors.push(`[path:${pathItem.id}] Unknown lessonId ${lid}`);
    }
  }

  for (const w of corpus.whatIfArticles) {
    if (!whatIfGroupIds.has(w.groupId)) errors.push(`[whatIf:${w.id}] Unknown groupId ${w.groupId}`);
    if (!domainIds.has(w.primaryDomainId)) errors.push(`[whatIf:${w.id}] Unknown primaryDomainId ${w.primaryDomainId}`);
    if (!assetIds.has(w.heroAssetId)) errors.push(`[whatIf:${w.id}] Unknown heroAssetId ${w.heroAssetId}`);
    for (const aid of w.visualAssetIds) {
      if (!assetIds.has(aid)) errors.push(`[whatIf:${w.id}] Unknown visualAssetId ${aid}`);
    }
    for (const vid of w.videoIds) {
      if (!videoIds.has(vid)) errors.push(`[whatIf:${w.id}] Unknown videoId ${vid}`);
    }
    for (const sid of w.sourceIds) {
      if (!sourceIds.has(sid)) errors.push(`[whatIf:${w.id}] Unknown sourceId ${sid}`);
    }
    for (const cid of w.claimIds) {
      if (!claimIds.has(cid)) errors.push(`[whatIf:${w.id}] Unknown claimId ${cid}`);
    }
    for (const link of w.knowledgeLinks) {
      if (!lessonIds.has(link.lessonId)) errors.push(`[whatIf:${w.id}] Unknown knowledgeLink lessonId ${link.lessonId}`);
    }
  }

  for (const col of corpus.editorialCollections) {
    for (const itemId of col.itemIds) {
      if (!lessonIds.has(itemId) && !whatIfIds.has(itemId)) {
        errors.push(`[collection:${col.id}] Unknown itemId ${itemId}`);
      }
    }
  }

  for (const quiz of corpus.quizzes) {
    if (!lessonIds.has(quiz.lessonId)) errors.push(`[quiz:${quiz.id}] Unknown lessonId ${quiz.lessonId}`);
    if (!sourceIds.has(quiz.sourceId)) errors.push(`[quiz:${quiz.id}] Unknown sourceId ${quiz.sourceId}`);
    if (quiz.assetId && !assetIds.has(quiz.assetId)) errors.push(`[quiz:${quiz.id}] Unknown assetId ${quiz.assetId}`);
    if (quiz.options && quiz.options.length > 0) {
      for (const opt of quiz.options) {
        if (opt !== quiz.correctAnswer) {
          const rat = quiz.distractorRationales?.[opt]?.trim() ?? '';
          if (rat.length < 8) {
            errors.push(`[quiz:${quiz.id}] Missing or too brief distractorRationale for wrong option "${opt}"`);
          }
        }
      }
    }
  }

  for (const quiz of corpus.whatIfQuizzes) {
    if (!whatIfIds.has(quiz.lessonId)) errors.push(`[whatIfQuiz:${quiz.id}] Unknown What If article lessonId ${quiz.lessonId}`);
    if (!sourceIds.has(quiz.sourceId)) errors.push(`[whatIfQuiz:${quiz.id}] Unknown sourceId ${quiz.sourceId}`);
    if (quiz.assetId && !assetIds.has(quiz.assetId)) errors.push(`[whatIfQuiz:${quiz.id}] Unknown assetId ${quiz.assetId}`);
    if (quiz.options && quiz.options.length > 0) {
      for (const opt of quiz.options) {
        if (opt !== quiz.correctAnswer) {
          const rat = quiz.distractorRationales?.[opt]?.trim() ?? '';
          if (rat.length < 8) {
            errors.push(`[whatIfQuiz:${quiz.id}] Missing or too brief distractorRationale for wrong option "${opt}"`);
          }
        }
      }
    }
  }

  for (const myth of corpus.myths) {
    for (const sid of myth.sourceIds) {
      if (!sourceIds.has(sid)) errors.push(`[myth:${myth.id}] Unknown sourceId ${sid}`);
    }
    for (const lid of myth.relatedLessonIds) {
      if (!lessonIds.has(lid)) errors.push(`[myth:${myth.id}] Unknown lessonId ${lid}`);
    }
  }

  for (const mapItem of corpus.maps) {
    if (!mapItem.sovereigntyVerified) {
      errors.push(`[map:${mapItem.id}] Sovereignty verification flag must be true`);
    }
  }

  // Enforce canonical report consistency across generated documentation
  const stats = computeCanonicalStats(corpus);
  const mediaRepPath = path.join(ROOT_DIR, 'MEDIA_COVERAGE_REPORT.md');
  const simRepPath = path.join(ROOT_DIR, 'SIMULATION_VALIDATION_REPORT.md');
  if (fs.existsSync(mediaRepPath)) {
    const rep = fs.readFileSync(mediaRepPath, 'utf8');
    if (!rep.includes(`Ảnh tư liệu / khoa học / lịch sử / giải phẫu thực tế (raster): ${stats.assetsPhotoRaster}`)) {
      errors.push('[reports] MEDIA_COVERAGE_REPORT.md is out of sync with corpusStats (run npm run reports)');
    }
  }
  if (fs.existsSync(simRepPath)) {
    const rep = fs.readFileSync(simRepPath, 'utf8');
    if (!rep.includes(`Mô hình định lượng có phương trình: ${stats.simulationsQuantitative}`)) {
      errors.push('[reports] SIMULATION_VALIDATION_REPORT.md is out of sync with corpusStats (run npm run reports)');
    }
  }

  if (errors.length > 0) {
    console.error(`Content validation failed with ${errors.length} error(s):`);
    for (const err of errors.slice(0, 60)) console.error(`  - ${err}`);
    if (errors.length > 60) console.error(`  ... and ${errors.length - 60} more`);
    process.exit(1);
  }

  console.log(
    `Content validation passed: ${corpus.domains.length} domains, ${corpus.branches.length} branches, ${corpus.lessons.length} lessons, ${corpus.whatIfGroups.length} What If groups, ${corpus.whatIfArticles.length} What If articles, ${corpus.quizzes.length + corpus.whatIfQuizzes.length} total quizzes, ${corpus.myths.length} myths, ${corpus.timelines.length} timelines, ${corpus.maps.length} maps, ${corpus.assets.length} assets, ${corpus.videos.length} videos.`,
  );
}

main();
