/**
 * Writes docs/CONTENT_CATALOG.md: one row per published story with its measured state and audit class.
 *
 *   npx tsx scripts/build-story-catalog.ts
 *
 * The class is computed from the story itself (edition, length against the 3.0 minimum, unique visuals,
 * generic sources) unless content/v2/audit/story-editorial-flags.json overrides it after a human read.
 * The numbers are measurements, not a verdict: a story still needs reading before it is rewritten.
 */
import fs from 'node:fs';
import path from 'node:path';
import { ROOT_DIR } from './lib/contentLoader.ts';

type AuditClass = 'keep' | 'edit' | 'rewrite' | 'media_sources' | 'verify' | 'overlap';

interface Block { type: string; text?: string; assetId?: string }
interface Story {
  id: string;
  title: string;
  categoryId: string;
  format: 'quick_read' | 'story' | 'deep_explore';
  edition?: string;
  version?: string;
  updatedAt?: string;
  wordCount: number;
  heroAssetId?: string;
  blocks: Block[];
  sources: Array<{ url: string }>;
  /** Batch file the story was read from; renaissance batches hold new stories. */
  sourceFile?: string;
}
interface Flags { auditedDate: string; entries: Record<string, { class: AuditClass; note: string }> }

const CLASS_LABEL: Record<AuditClass, string> = {
  keep: 'Giữ nguyên',
  edit: 'Biên tập lại',
  rewrite: 'Viết lại toàn diện',
  media_sources: 'Bổ sung hình ảnh và nguồn',
  verify: 'Cần xác minh',
  overlap: 'Trùng lặp hoặc giá trị thấp',
};
const FORMAT_LABEL = { quick_read: 'Đọc nhanh', story: 'Câu chuyện', deep_explore: 'Khám phá sâu' } as const;
const MIN_WORDS = { quick_read: 500, story: 1000, deep_explore: 2500 } as const;
const GENERIC_SOURCE = /openstax|britannica|khanacademy|wikipedia|mathworld|hyperphysics/i;

export function measure(story: Story) {
  const visuals = new Set([story.heroAssetId, ...story.blocks.filter((b) => b.type === 'figure').map((b) => b.assetId)].filter(Boolean)).size;
  const videos = story.blocks.filter((b) => b.type === 'video').length;
  const genericSources = story.sources.filter((s) => GENERIC_SOURCE.test(s.url)).length;
  return { visuals, videos, genericSources, sources: story.sources.length };
}

export function classify(story: Story, flag?: { class: AuditClass; note: string }): { cls: AuditClass; note: string } {
  if (flag) return { cls: flag.class, note: flag.note };
  const m = measure(story);
  const genericNote = m.genericSources > 0 ? ` ${m.genericSources}/${m.sources} nguồn là tài liệu tổng quát, cần thay bằng nguồn gốc.` : '';
  if (story.edition === '3.0') {
    if ((story.version ?? '').startsWith('3.1')) {
      const isNew = /renaissance/.test(story.sourceFile ?? '');
      return { cls: 'keep', note: `${isNew ? 'Bài mới' : 'Viết lại'} trong đợt Content Renaissance (${story.updatedAt}).` };
    }
    return { cls: 'keep', note: 'Bài mẫu chuẩn 3.0; chưa đọc lại trong đợt này.' };
  }
  const min = MIN_WORDS[story.format];
  if (story.wordCount < 400) {
    return { cls: 'rewrite', note: `Chỉ ${story.wordCount} từ, quá mỏng so với chuẩn 3.0; ${m.visuals === 0 ? 'chưa có ảnh' : `${m.visuals} hình`}.${genericNote}` };
  }
  if (story.wordCount < min && story.format !== 'quick_read') {
    if (m.visuals === 0) return { cls: 'rewrite', note: `${story.wordCount} từ, dưới mức ${min.toLocaleString('vi-VN')} từ của định dạng, chưa có ảnh.${genericNote}` };
    return { cls: 'edit', note: `${story.wordCount} từ, dưới mức ${min.toLocaleString('vi-VN')} từ; đã có ${m.visuals} hình, cần dựng lại mạch kể.${genericNote}` };
  }
  if (m.visuals === 0) return { cls: 'media_sources', note: `Đủ độ dài cho định dạng nhưng chưa có ảnh.${genericNote}` };
  return { cls: m.genericSources > 0 ? 'media_sources' : 'edit', note: `Có ${m.visuals} hình; cần soát văn phong theo chuẩn 3.0.${genericNote}` };
}

function cell(text: string): string {
  return text.replace(/\|/g, '/').replace(/\s+/g, ' ').trim();
}

function main() {
  const storiesDir = path.join(ROOT_DIR, 'content', 'v2', 'stories');
  const stories: Story[] = fs.readdirSync(storiesDir).filter((f) => f.endsWith('.json')).sort()
    .flatMap((f) => (JSON.parse(fs.readFileSync(path.join(storiesDir, f), 'utf8')) as Story[]).map((s) => ({ ...s, sourceFile: f })))
    .sort((a, b) => a.id.localeCompare(b.id));
  const flags: Flags = JSON.parse(fs.readFileSync(path.join(ROOT_DIR, 'content', 'v2', 'audit', 'story-editorial-flags.json'), 'utf8'));
  const categories: Array<{ id: string; name?: string; nameVi?: string; title?: string }> = JSON.parse(
    fs.readFileSync(path.join(ROOT_DIR, 'content', 'v2', 'categories.json'), 'utf8'),
  );
  const catName = new Map(categories.map((c) => [c.id, c.nameVi ?? c.name ?? c.title ?? c.id]));
  const corpusAudit = JSON.parse(fs.readFileSync(path.join(ROOT_DIR, 'content', 'v2', 'audit', 'v3-corpus-audit.json'), 'utf8'));

  const rows = stories.map((s) => ({ s, m: measure(s), ...classify(s, flags.entries[s.id]) }));
  const count = (cls: AuditClass) => rows.filter((r) => r.cls === cls).length;

  const md: string[] = [];
  md.push('# Danh mục bài viết KnowledgeVerse');
  md.push('');
  md.push(`Cập nhật ${flags.auditedDate}. Tệp này do \`npx tsx scripts/build-story-catalog.ts\` tạo ra từ \`content/v2/stories\` và \`content/v2/audit/story-editorial-flags.json\`; sửa cờ biên tập trong tệp JSON rồi chạy lại lệnh, không sửa tay bảng dưới.`);
  md.push('');
  md.push('Kho ý tưởng chưa viết nằm ở [CONTENT_BACKLOG.md](CONTENT_BACKLOG.md) (danh sách tuyển chọn có nguồn và gợi ý hình) và [TOPIC_BACKLOG_INDEX.md](TOPIC_BACKLOG_INDEX.md) (chỉ mục 1.619 chủ đề trong `content/v2/topic-backlog.json`).');
  md.push('');
  md.push('## Cách phân loại');
  md.push('');
  md.push('Mỗi bài có một nhãn. Nhãn lấy từ số đo của chính bài viết, trừ khi biên tập viên đã đọc và gắn cờ riêng.');
  md.push('');
  md.push('| Nhãn | Khi nào dùng |');
  md.push('|---|---|');
  md.push('| Giữ nguyên | Bài đạt chuẩn 3.0 (ảnh có giấy phép, nguồn gốc, độ dài đúng định dạng). |');
  md.push('| Biên tập lại | Nội dung đúng, đã có hình, nhưng mạch kể hoặc độ dài chưa đạt chuẩn 3.0. |');
  md.push('| Viết lại toàn diện | Bài quá ngắn so với định dạng và chưa có ảnh; giữ ID và đường dẫn, viết lại từ nghiên cứu mới. |');
  md.push('| Bổ sung hình ảnh và nguồn | Văn bản đủ dùng nhưng thiếu ảnh hoặc còn dựa vào nguồn tổng quát. |');
  md.push('| Cần xác minh | Có khẳng định bị tranh cãi, phóng đại hoặc số liệu đã cũ; sửa trước mọi việc khác. |');
  md.push('| Trùng lặp hoặc giá trị thấp | Chồng lấn với bài khác; gộp hoặc đổi góc, không xóa tùy tiện. |');
  md.push('');
  md.push('Chuẩn độ dài 3.0: đọc nhanh từ 500 từ, câu chuyện từ 1.000 từ, khám phá sâu từ 2.500 từ. Nguồn tổng quát là OpenStax, Britannica, Khan Academy, Wikipedia, MathWorld và HyperPhysics: dùng để định hướng, không dùng làm nguồn kiểm chứng chính.');
  md.push('');
  md.push('## Tổng quan');
  md.push('');
  md.push(`- Bài đã xuất bản: ${rows.length}, trong đó ${rows.filter((r) => r.s.edition === '3.0').length} bài đạt chuẩn 3.0.`);
  for (const cls of Object.keys(CLASS_LABEL) as AuditClass[]) md.push(`- ${CLASS_LABEL[cls]}: ${count(cls)} bài.`);
  md.push(`- Bài chưa có ảnh nào: ${rows.filter((r) => r.m.visuals === 0).length}. Bài có ít nhất một nguồn tổng quát: ${rows.filter((r) => r.m.genericSources > 0).length}.`);
  const v1 = corpusAudit.v1Audit?.byBucket ?? {};
  const n = (x: number | undefined) => (x ?? 0).toLocaleString('vi-VN');
  md.push(`- Kho lưu trữ 1.x (${n(corpusAudit.v1Audit?.total)} mục bài học, What If và ngộ nhận) đã được máy phân loại ngày ${corpusAudit.auditedAt} trong \`content/v2/audit/v3-corpus-audit.json\`: giữ ${n(v1.good_keep)}, nên viết lại ${n(v1.good_topic_rewrite)}, nên đổi góc ${n(v1.potential_reangle)}, trùng lặp ${n(v1.duplicate)}, chung chung ${n(v1.boring_generic)}, rủi ro nguồn hoặc độ chính xác ${n(v1.source_or_accuracy_risk)}. Đợt này không sửa kho 1.x.`);
  md.push('');
  md.push('## Thứ tự ưu tiên');
  md.push('');
  md.push('1. Cần xác minh: sửa khẳng định sai hoặc phóng đại trước, vì bài đang hiển thị cho người đọc.');
  md.push('2. Viết lại toàn diện những bài có chủ đề hấp dẫn nhất, theo quy trình trong [EDITORIAL_GUIDELINES_VI.md](EDITORIAL_GUIDELINES_VI.md).');
  md.push('3. Gộp hoặc đổi góc các bài trùng lặp.');
  md.push('4. Bổ sung ảnh và nguồn gốc cho bài còn lại.');
  md.push('');
  md.push('## Danh mục từng bài');
  md.push('');
  md.push('| ID | Tiêu đề | Chuyên mục | Định dạng | Từ | Hình | Video | Nguồn | Phân loại | Ghi chú |');
  md.push('|---|---|---|---|---:|---:|---:|---:|---|---|');
  for (const r of rows) {
    md.push(`| ${r.s.id} | ${cell(r.s.title)} | ${cell(catName.get(r.s.categoryId) ?? r.s.categoryId)} | ${FORMAT_LABEL[r.s.format]} | ${r.s.wordCount.toLocaleString('vi-VN')} | ${r.m.visuals} | ${r.m.videos} | ${r.m.sources} | ${CLASS_LABEL[r.cls]} | ${cell(r.note)} |`);
  }
  md.push('');
  fs.writeFileSync(path.join(ROOT_DIR, 'docs', 'CONTENT_CATALOG.md'), md.join('\n'), 'utf8');
  console.log(`Wrote docs/CONTENT_CATALOG.md: ${rows.length} stories, ${(Object.keys(CLASS_LABEL) as AuditClass[]).map((c) => `${c} ${count(c)}`).join(', ')}.`);
}

if (process.argv[1]?.endsWith('build-story-catalog.ts')) main();
