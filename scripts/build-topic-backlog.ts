import fs from 'node:fs';
import path from 'node:path';
import { BACKLOG_PART_1, type RawBacklogEntry } from './data/backlogPart1.ts';
import { BACKLOG_PART_2 } from './data/backlogPart2.ts';
import { BACKLOG_PART_3 } from './data/backlogPart3.ts';
import { BACKLOG_PART_4 } from './data/backlogPart4.ts';
import { BACKLOG_PART_5 } from './data/backlogPart5.ts';

interface BacklogItem extends RawBacklogEntry {
  topicId: string;
  categoryId: string;
  status: 'queued' | 'published';
  publishedStoryId?: string;
}

const CATEGORY_ORDER = [
  'neu-nhu',
  'tai-sao-lai-the',
  'the-gioi-van-hanh',
  'the-gioi-da-tung',
  'bo-nao-ky-la',
  'nghe-vo-ly',
  'hieu-sai',
  'chua-co-loi-giai',
  'phat-minh-tinh-co',
  'nghich-ly',
  'tien-bac-cuoc-song',
  'tuong-lai',
  'the-gioi-vo-hinh',
  'sinh-vat-ky-la',
  'vu-tru-ton-tai',
  'binh-thuong-la-thuong',
];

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
  let inter = 0;
  for (const x of a) if (b.has(x)) inter++;
  const union = a.size + b.size - inter;
  return union === 0 ? 0 : inter / union;
}

function main() {
  const rootDir = process.cwd();
  const categories = JSON.parse(
    fs.readFileSync(path.join(rootDir, 'content', 'v2', 'categories.json'), 'utf8'),
  ) as Array<{ id: string; title: string; tagline: string }>;

  const merged: Record<string, RawBacklogEntry[]> = {};
  for (const cat of CATEGORY_ORDER) {
    merged[cat] = [];
  }

  for (const part of [BACKLOG_PART_1, BACKLOG_PART_2, BACKLOG_PART_3, BACKLOG_PART_4, BACKLOG_PART_5]) {
    for (const [cat, items] of Object.entries(part)) {
      if (!merged[cat]) merged[cat] = [];
      merged[cat].push(...items);
    }
  }

  const seenExact = new Set<string>();
  const seenTokens: Array<{ id: string; title: string; tokens: Set<string> }> = [];
  const allItems: BacklogItem[] = [];
  const duplicatesRemoved: Array<{ title: string; matchedTitle: string }> = [];

  for (let cIdx = 0; cIdx < CATEGORY_ORDER.length; cIdx++) {
    const catId = CATEGORY_ORDER[cIdx];
    if (!catId) continue;
    const items = merged[catId] ?? [];
    let seq = 1;
    for (const item of items) {
      const cleanTitle = item.title.replace(/\s+/g, ' ').trim();
      const normKey = normalizeTokens(cleanTitle).join(' ');
      if (!normKey) continue;
      if (seenExact.has(normKey)) {
        duplicatesRemoved.push({ title: cleanTitle, matchedTitle: normKey });
        continue;
      }

      const tokSet = new Set(normalizeTokens(cleanTitle));
      let nearMatch: string | null = null;
      if (tokSet.size >= 5) {
        for (const prev of seenTokens) {
          if (jaccard(tokSet, prev.tokens) >= 0.78) {
            nearMatch = prev.title;
            break;
          }
        }
      }
      if (nearMatch) {
        duplicatesRemoved.push({ title: cleanTitle, matchedTitle: nearMatch });
        continue;
      }

      seenExact.add(normKey);
      const topicId = `top-${String(cIdx + 1).padStart(2, '0')}-${String(seq).padStart(3, '0')}`;
      seq++;
      seenTokens.push({ id: topicId, title: cleanTitle, tokens: tokSet });
      allItems.push({
        topicId,
        categoryId: catId,
        title: cleanTitle,
        angle: item.angle.trim(),
        format: item.format,
        topics: item.topics,
        sourceLead: item.sourceLead,
        appealScore: item.appealScore,
        status: 'queued',
      });
    }
  }

  const outPath = path.join(rootDir, 'content', 'v2', 'topic-backlog.json');
  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  fs.writeFileSync(
    outPath,
    JSON.stringify(
      {
        version: '2.0.0',
        generatedAt: new Date().toISOString().slice(0, 10),
        totalTopics: allItems.length,
        duplicatesSkipped: duplicatesRemoved.length,
        items: allItems,
      },
      null,
      2,
    ),
    'utf8',
  );

  const byCatCount: Record<string, number> = {};
  const byFormatCount: Record<string, number> = { quick_read: 0, story: 0, deep_explore: 0 };
  for (const it of allItems) {
    byCatCount[it.categoryId] = (byCatCount[it.categoryId] ?? 0) + 1;
    byFormatCount[it.format] = (byFormatCount[it.format] ?? 0) + 1;
  }

  const md: string[] = [
    '# Danh mục Ý tưởng Chủ đề KnowledgeVerse 2.0 (Giai đoạn B)',
    '',
    `Tổng số ý tưởng chủ đề nguyên bản đã sàng lọc và khử trùng lặp: **${allItems.length}** chủ đề thuộc 16 chuyên mục khám phá (mục tiêu tối thiểu: 1.500).`,
    '',
    '## 1. Phân bố theo 16 chuyên mục',
    '',
    '| STT | Mã chuyên mục | Chuyên mục | Số ý tưởng | Mô tả định hướng biên tập |',
    '|---:|---|---|---:|---|',
  ];

  categories.forEach((cat, idx) => {
    md.push(`| ${idx + 1} | \`${cat.id}\` | ${cat.title} | ${byCatCount[cat.id] ?? 0} | ${cat.tagline} |`);
  });

  md.push(
    '',
    '## 2. Phân bố theo định dạng đọc',
    '',
    `- Đọc nhanh (150 đến 300 từ): ${byFormatCount.quick_read} ý tưởng`,
    `- Câu chuyện (400 đến 900 từ): ${byFormatCount.story} ý tưởng`,
    `- Khám phá sâu (1.000 đến 2.000 từ): ${byFormatCount.deep_explore} ý tưởng`,
    '',
    '## 3. Tiêu chuẩn lọc và khử trùng lặp',
    '',
    '- Mọi chủ đề đều xuất phát từ một câu hỏi khơi gợi tò mò, tình huống cụ thể hoặc cơ chế bất ngờ gắn với đời sống.',
    '- Kiểm tra trùng lặp tự động bằng chuẩn hóa không dấu và độ tương đồng tập từ Jaccard để loại bỏ các ý tưởng trùng cơ chế.',
    '- Toàn bộ kho lưu trữ gốc tại `content/v2/topic-backlog.json` đóng vai trò ngân hàng chủ đề cho các đợt xuất bản từ 25 đến 50 bài mỗi lượt.',
    '',
    '## 4. Chủ đề tiêu biểu từng chuyên mục',
    '',
  );

  for (const cat of categories) {
    const sample = allItems.filter((x) => x.categoryId === cat.id).slice(0, 5);
    md.push(`### ${cat.title}`);
    sample.forEach((s) => {
      md.push(`- \`${s.topicId}\`: ${s.title}`);
    });
    md.push('');
  }

  const catalogPath = path.join(rootDir, 'docs', 'TOPIC_BACKLOG_INDEX.md');
  fs.writeFileSync(catalogPath, md.join('\n'), 'utf8');

  console.log(`Built topic backlog: ${allItems.length} unique topics (${duplicatesRemoved.length} duplicates removed).`);
  if (duplicatesRemoved.length > 0) {
    console.log('Removed duplicates:', duplicatesRemoved);
  }
  console.log('By category:', byCatCount);
}

main();
