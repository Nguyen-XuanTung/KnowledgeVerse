import fs from 'node:fs';
import path from 'node:path';
import { loadCorpus, ROOT_DIR } from './lib/contentLoader.ts';
import { loadV2Data } from './validate-v2.ts';

export type V3AuditBucket =
  | 'good_keep'
  | 'good_topic_rewrite'
  | 'potential_reangle'
  | 'duplicate'
  | 'boring_generic'
  | 'source_or_accuracy_risk';

interface V1AuditRawItem {
  id: string;
  kind: 'lesson' | 'what_if' | 'myth' | 'big_question';
  title: string;
  domainOrGroup: string;
  classification: string;
  reasons: string[];
  targetV2CategoryId: string;
}

function normalizeTokens(text: string): string[] {
  return text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length > 2);
}

function jaccard(a: Set<string>, b: Set<string>): number {
  if (a.size === 0 || b.size === 0) return 0;
  let inter = 0;
  for (const x of a) if (b.has(x)) inter++;
  const union = a.size + b.size - inter;
  return union === 0 ? 0 : inter / union;
}

function mapV1ClassToBucket(cls: string): V3AuditBucket {
  switch (cls) {
    case 'keep_archive':
      return 'good_keep';
    case 'full_rewrite':
      return 'good_topic_rewrite';
    case 'light_edit':
      return 'potential_reangle';
    case 'duplicate':
      return 'duplicate';
    case 'low_appeal':
    case 'archived_hidden':
      return 'boring_generic';
    case 'needs_verification':
      return 'source_or_accuracy_risk';
    default:
      return 'boring_generic';
  }
}

function main() {
  const corpus = loadCorpus();
  const v2 = loadV2Data();

  // 1. Audit v1 corpus (using v1-content-audit.json + live cross-check against corpus counts)
  const v1AuditPath = path.join(ROOT_DIR, 'content', 'v2', 'audit', 'v1-content-audit.json');
  const v1Raw = JSON.parse(fs.readFileSync(v1AuditPath, 'utf8')) as {
    totalItemsAudited: number;
    items: V1AuditRawItem[];
  };

  const v1ByBucket: Record<V3AuditBucket, number> = {
    good_keep: 0,
    good_topic_rewrite: 0,
    potential_reangle: 0,
    duplicate: 0,
    boring_generic: 0,
    source_or_accuracy_risk: 0,
  };
  const v1ByKind: Record<string, Record<V3AuditBucket, number>> = {};

  for (const item of v1Raw.items) {
    const bucket = mapV1ClassToBucket(item.classification);
    v1ByBucket[bucket]++;
    if (!v1ByKind[item.kind]) {
      v1ByKind[item.kind] = {
        good_keep: 0,
        good_topic_rewrite: 0,
        potential_reangle: 0,
        duplicate: 0,
        boring_generic: 0,
        source_or_accuracy_risk: 0,
      };
    }
    v1ByKind[item.kind]![bucket]++;
  }

  // 2. Audit all 105 v2 stories for depth, storytelling variety, visual density, video presence, and source depth
  const v2ByBucket: Record<V3AuditBucket, number> = {
    good_keep: 0,
    good_topic_rewrite: 0,
    potential_reangle: 0,
    duplicate: 0,
    boring_generic: 0,
    source_or_accuracy_risk: 0,
  };

  const v2Details: Array<{
    id: string;
    slug: string;
    title: string;
    categoryId: string;
    format: string;
    wordCount: number;
    figureCount: number;
    hasHero: boolean;
    videoCount: number;
    simulationCount: number;
    sourceCount: number;
    bucket: V3AuditBucket;
    reasons: string[];
  }> = [];

  const seenV2TitleSets: Array<{ id: string; tokens: Set<string> }> = [];
  let totalV2Words = 0;
  let totalV2Heroes = 0;
  let totalV2InlineFigures = 0;
  let totalV2InlineVideos = 0;
  let totalV2InlineSims = 0;

  for (const s of v2.stories) {
    const figureCount = s.blocks.filter((b) => b.type === 'figure').length;
    const hasHero = Boolean(s.heroAssetId);
    const videoCount = s.blocks.filter((b) => (b as { type: string }).type === 'video').length;
    const simulationCount = s.blocks.filter((b) => b.type === 'simulation').length;
    const totalVisuals = (hasHero ? 1 : 0) + figureCount;
    const sourceCount = s.sources.length;

    totalV2Words += s.wordCount;
    if (hasHero) totalV2Heroes++;
    totalV2InlineFigures += figureCount;
    totalV2InlineVideos += videoCount;
    totalV2InlineSims += simulationCount;

    const reasons: string[] = [];
    const tok = new Set(normalizeTokens(s.title));
    let dupMatch: string | null = null;
    for (const prev of seenV2TitleSets) {
      if (jaccard(tok, prev.tokens) >= 0.68) {
        dupMatch = prev.id;
        break;
      }
    }
    seenV2TitleSets.push({ id: s.id, tokens: tok });

    let bucket: V3AuditBucket = 'good_topic_rewrite';

    if (dupMatch) {
      bucket = 'duplicate';
      reasons.push(`Gần trùng chủ đề với ${dupMatch}.`);
    } else if (sourceCount < 2 && (s.categoryId === 'chua-co-loi-giai' || s.categoryId === 'bo-nao-ky-la' || s.categoryId === 'hieu-sai')) {
      bucket = 'source_or_accuracy_risk';
      reasons.push('Chủ đề nhạy cảm hoặc biên giới khoa học mới chỉ có dưới 2 nguồn đối chiếu.');
    } else if (totalVisuals >= 4 && videoCount >= 1 && s.wordCount >= 900) {
      bucket = 'good_keep';
      reasons.push('Đạt độ sâu kể chuyện, hình ảnh và video chuẩn 3.0.');
    } else if (s.wordCount < 450 && totalVisuals === 0) {
      bucket = 'potential_reangle';
      reasons.push('Độ dài ngắn kiểu bài đọc nhanh, chưa có hình ảnh minh họa hay video bổ trợ.');
    } else if (/^(Tại sao|Làm sao|Điều gì|Nếu|Một|Trên|Vì sao|Có)/i.test(s.title)) {
      bucket = 'good_topic_rewrite';
      reasons.push(
        `Chủ đề gợi tò mò tốt nhưng độ dài còn ngắn (${s.wordCount} từ), thiếu hình ảnh trực quan (${totalVisuals} ảnh) và chưa có video (${videoCount}).`,
      );
    } else {
      bucket = 'potential_reangle';
      reasons.push(
        `Chủ đề ổn nhưng cần đổi góc kể chuyện hấp dẫn hơn, tăng chiều sâu (${s.wordCount} từ) và bổ sung hình ảnh (${totalVisuals}) + video.`,
      );
    }

    if (totalVisuals === 0) reasons.push('Thiếu hoàn toàn hình ảnh minh họa (0 hero, 0 hình trong bài).');
    if (videoCount === 0) reasons.push('Chưa tích hợp video giải thích hoặc thí nghiệm.');

    v2ByBucket[bucket]++;
    v2Details.push({
      id: s.id,
      slug: s.slug,
      title: s.title,
      categoryId: s.categoryId,
      format: s.format,
      wordCount: s.wordCount,
      figureCount,
      hasHero,
      videoCount,
      simulationCount,
      sourceCount,
      bucket,
      reasons,
    });
  }

  // Priority top 25 v2 stories to rewrite into KnowledgeVerse 3.0 flagship quality
  const priorityIds = [
    'st-040', 'st-100', 'st-001', 'st-002', 'st-004',
    'st-005', 'st-007', 'st-020', 'st-025', 'st-034',
    'st-092', 'st-016', 'st-017', 'st-019', 'st-028',
    'st-039', 'st-042', 'st-062', 'st-084', 'st-087',
    'st-093', 'st-094', 'st-098', 'st-008', 'st-011',
  ];
  const priorityRewrites = priorityIds
    .map((id) => v2Details.find((d) => d.id === id))
    .filter((x): x is NonNullable<typeof x> => Boolean(x));

  // 3. Audit 1,581 backlog topics
  const backlogByBucket: Record<V3AuditBucket, number> = {
    good_keep: 0,
    good_topic_rewrite: 0,
    potential_reangle: 0,
    duplicate: 0,
    boring_generic: 0,
    source_or_accuracy_risk: 0,
  };

  const seenBacklogTokens: Array<{ topicId: string; title: string; tokens: Set<string> }> = [];
  const backlogDuplicates: Array<{ topicId: string; title: string; matchedTitle: string }> = [];
  const backlogWeakOrGeneric: Array<{ topicId: string; title: string; reason: string }> = [];
  const genericPrefixRe = /^(Tìm hiểu về|Khái niệm|Tổng quan|Giới thiệu|Định nghĩa)\b/i;

  for (const item of v2.backlog.items) {
    const tok = new Set(normalizeTokens(item.title));
    let dupTitle: string | null = null;
    if (tok.size >= 4) {
      for (const prev of seenBacklogTokens) {
        if (jaccard(tok, prev.tokens) >= 0.66) {
          dupTitle = prev.title;
          break;
        }
      }
    }
    seenBacklogTokens.push({ topicId: item.topicId, title: item.title, tokens: tok });

    if (dupTitle) {
      backlogByBucket.duplicate++;
      backlogDuplicates.push({ topicId: item.topicId, title: item.title, matchedTitle: dupTitle });
    } else if (genericPrefixRe.test(item.title.trim()) || item.title.trim().length < 22) {
      backlogByBucket.boring_generic++;
      backlogWeakOrGeneric.push({ topicId: item.topicId, title: item.title, reason: 'Tiêu đề ngắn hoặc mang tính định nghĩa chung chung.' });
    } else if (!item.sourceLead || item.sourceLead.trim().length < 4) {
      backlogByBucket.source_or_accuracy_risk++;
    } else if (item.angle.trim().length < 45) {
      backlogByBucket.potential_reangle++;
      backlogWeakOrGeneric.push({ topicId: item.topicId, title: item.title, reason: 'Góc tiếp cận (angle) còn mỏng, cần làm rõ chi tiết bất ngờ.' });
    } else if (item.status === 'published') {
      backlogByBucket.good_topic_rewrite++;
    } else {
      backlogByBucket.good_keep++;
    }
  }

  const report = {
    auditedAt: new Date().toISOString().slice(0, 10),
    liveCorpusCounts: {
      v1Lessons: corpus.lessons.length,
      v1WhatIf: corpus.whatIfArticles.length,
      v1Myths: corpus.myths.length,
      v1BigQuestions: corpus.bigQuestions.length,
      v1Total: corpus.lessons.length + corpus.whatIfArticles.length + corpus.myths.length + corpus.bigQuestions.length,
      v2Stories: v2.stories.length,
      v2Anthologies: v2.anthologies.length,
      backlogTopics: v2.backlog.items.length,
      assets: corpus.assets.length,
      videos: corpus.videos.length,
    },
    v1Audit: {
      total: v1Raw.totalItemsAudited,
      byBucket: v1ByBucket,
      byKind: v1ByKind,
    },
    v2Audit: {
      total: v2.stories.length,
      avgWordCount: Math.round(totalV2Words / Math.max(1, v2.stories.length)),
      storiesWithHero: totalV2Heroes,
      storiesWithoutHero: v2.stories.length - totalV2Heroes,
      totalInlineFigures: totalV2InlineFigures,
      storiesWithZeroInlineFigures: v2Details.filter((d) => d.figureCount === 0).length,
      totalInlineVideos: totalV2InlineVideos,
      totalInlineSimulations: totalV2InlineSims,
      byBucket: v2ByBucket,
      priorityRewrites,
      stories: v2Details,
    },
    backlogAudit: {
      total: v2.backlog.items.length,
      byBucket: backlogByBucket,
      nearDuplicatesFound: backlogDuplicates.slice(0, 40),
      nearDuplicatesCount: backlogDuplicates.length,
      weakOrGenericSample: backlogWeakOrGeneric.slice(0, 30),
      weakOrGenericCount: backlogWeakOrGeneric.length,
    },
  };

  const outJsonPath = path.join(ROOT_DIR, 'content', 'v2', 'audit', 'v3-corpus-audit.json');
  fs.writeFileSync(outJsonPath, JSON.stringify(report, null, 2) + '\n', 'utf8');

  console.log('V3 Corpus Audit Complete:');
  console.log('  v1 Total:', report.v1Audit.total, '| Buckets:', report.v1Audit.byBucket);
  console.log('  v2 Total:', report.v2Audit.total, '| avgWords:', report.v2Audit.avgWordCount, '| heroes:', report.v2Audit.storiesWithHero, '| inlineFigs:', report.v2Audit.totalInlineFigures, '| videos:', report.v2Audit.totalInlineVideos, '| Buckets:', report.v2Audit.byBucket);
  console.log('  Backlog Total:', report.backlogAudit.total, '| nearDups:', report.backlogAudit.nearDuplicatesCount, '| weak:', report.backlogAudit.weakOrGenericCount, '| Buckets:', report.backlogAudit.byBucket);
}

main();
