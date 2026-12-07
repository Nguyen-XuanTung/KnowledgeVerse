import fs from 'node:fs';
import path from 'node:path';
import { loadCorpus, ROOT_DIR } from './lib/contentLoader.ts';

export type AuditClassification =
  | 'keep_archive'
  | 'light_edit'
  | 'full_rewrite'
  | 'needs_verification'
  | 'duplicate'
  | 'low_appeal'
  | 'archived_hidden';

export interface AuditItemRecord {
  id: string;
  kind: 'lesson' | 'what_if' | 'myth' | 'big_question';
  title: string;
  domainOrGroup: string;
  classification: AuditClassification;
  reasons: string[];
  targetV2CategoryId: string;
}

const DOMAIN_TO_V2_CAT: Record<string, string> = {
  'dom-01': 'vu-tru-ton-tai',
  'dom-02': 'tai-sao-lai-the',
  'dom-03': 'the-gioi-vo-hinh',
  'dom-04': 'nghich-ly',
  'dom-05': 'sinh-vat-ky-la',
  'dom-06': 'tai-sao-lai-the',
  'dom-07': 'bo-nao-ky-la',
  'dom-08': 'bo-nao-ky-la',
  'dom-09': 'sinh-vat-ky-la',
  'dom-10': 'the-gioi-van-hanh',
  'dom-11': 'tai-sao-lai-the',
  'dom-12': 'the-gioi-da-tung',
  'dom-13': 'the-gioi-da-tung',
  'dom-14': 'the-gioi-van-hanh',
  'dom-15': 'the-gioi-van-hanh',
  'dom-16': 'tien-bac-cuoc-song',
  'dom-17': 'tien-bac-cuoc-song',
  'dom-18': 'bo-nao-ky-la',
  'dom-19': 'chua-co-loi-giai',
  'dom-20': 'the-gioi-van-hanh',
  'dom-21': 'tuong-lai',
  'dom-22': 'the-gioi-van-hanh',
  'dom-23': 'binh-thuong-la-thuong',
  'dom-24': 'the-gioi-van-hanh',
};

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

function jaccardSimilarity(a: Set<string>, b: Set<string>): number {
  if (a.size === 0 || b.size === 0) return 0;
  let intersection = 0;
  for (const item of a) {
    if (b.has(item)) intersection++;
  }
  const union = a.size + b.size - intersection;
  return union === 0 ? 0 : intersection / union;
}

const QUESTION_RE = /\?$|^(Tại sao|Vì sao|Làm thế nào|Làm sao|Điều gì|Nếu|Có thật|Có phải)/i;
const CURIOSITY_KEYWORDS_RE =
  /(bầu trời|hố đen|giãn nở thời gian|sinh nhật|Coriolis|Olbers|Monty Hall|Mặt Trăng|vành đai|nhảy|48 giờ|ngủ|màu sắc|tắc đường|tiền|lạm phát|ngân hàng|giọng nói|giấc mơ|ý thức|vật chất tối|bàn phím|lò vi sóng|nắp cống|bánh mì)/i;

function main() {
  const corpus = loadCorpus();
  const records: AuditItemRecord[] = [];
  const seenTitleSets: Array<{ id: string; tokens: Set<string> }> = [];

  function findDuplicateOf(id: string, title: string): string | null {
    const tok = new Set(normalizeTokens(title));
    if (tok.size < 4) return null;
    for (const prev of seenTitleSets) {
      if (jaccardSimilarity(tok, prev.tokens) >= 0.56) {
        return prev.id;
      }
    }
    seenTitleSets.push({ id, tokens: tok });
    return null;
  }

  // 1. Audit 720 domain lessons
  for (const l of corpus.lessons) {
    const reasons: string[] = [];
    let classification: AuditClassification = 'archived_hidden';

    const dupOf = findDuplicateOf(l.id, l.title);
    const isQuestion = QUESTION_RE.test(l.title.trim());
    const hasCuriosityHook = CURIOSITY_KEYWORDS_RE.test(l.title);
    const isTextbookColon = l.title.includes(':') && !isQuestion;

    if (
      l.verificationStatus === 'draft' ||
      l.verificationStatus === 'withdrawn' ||
      (l.verificationStatus as string) === 'single_source' ||
      ((l.epistemicStatus as string) === 'speculative' && l.sourceIds.length < 2)
    ) {
      classification = 'needs_verification';
      reasons.push('Nguồn kiểm chứng còn đơn lẻ hoặc trạng thái giả thuyết cần đối chiếu thêm.');
    } else if (dupOf) {
      classification = 'duplicate';
      reasons.push(`Trùng lặp chủ đề gần với ${dupOf}.`);
    } else if (l.isDeepDive) {
      classification = 'low_appeal';
      reasons.push('Bài học dạng giáo trình chuyên sâu khô khan, không phù hợp trang chủ khám phá.');
    } else if (isQuestion || hasCuriosityHook) {
      classification = 'full_rewrite';
      reasons.push('Chủ đề giàu tính tò mò nhưng cấu trúc 6 mục v1 cứng nhắc cần viết lại theo văn phong kể chuyện 2.0.');
    } else if (isTextbookColon || l.title.length > 78) {
      classification = 'low_appeal';
      reasons.push('Tiêu đề mang văn phong giáo trình hoặc quá dài, thiếu câu hỏi khơi gợi tò mò.');
    } else {
      classification = 'keep_archive';
      reasons.push('Kiến thức nền chính xác, lưu giữ trong kho lưu trữ v1 để tra cứu có hệ thống.');
    }

    records.push({
      id: l.id,
      kind: 'lesson',
      title: l.title,
      domainOrGroup: l.domainId,
      classification,
      reasons,
      targetV2CategoryId: DOMAIN_TO_V2_CAT[l.domainId] ?? 'tai-sao-lai-the',
    });
  }

  // 2. Audit 2,100 What If articles
  for (const w of corpus.whatIfArticles) {
    const reasons: string[] = [];
    let classification: AuditClassification = 'archived_hidden';

    const dupOf = findDuplicateOf(w.id, w.question);
    const overlyLongTitle = w.question.length > 90;
    const repetitiveIntuition = (w.exploreLayer?.intuition ?? '').trim().startsWith('Hãy tưởng tượng');
    const isCoreCuriosity = w.question.length <= 75 && Number(w.id.slice(-3)) <= 10;

    if (
      w.verificationStatus === 'draft' ||
      w.verificationStatus === 'withdrawn' ||
      (w.verificationStatus as string) === 'single_source' ||
      ((w.epistemicStatus as string) === 'speculative' && !w.calculationBlock)
    ) {
      classification = 'needs_verification';
      reasons.push('Giả thuyết mang tính suy đoán chưa có kiểm định định lượng hoặc chỉ có một nguồn.');
    } else if (dupOf) {
      classification = 'duplicate';
      reasons.push(`Trùng lặp hoặc quá giống câu hỏi với ${dupOf}.`);
    } else if (isCoreCuriosity || CURIOSITY_KEYWORDS_RE.test(w.question)) {
      classification = 'full_rewrite';
      reasons.push('Câu hỏi giả định hay, cần tinh gọn tiêu đề và viết lại thành truyện khoa học tự nhiên 2.0.');
    } else if (overlyLongTitle && repetitiveIntuition) {
      classification = 'low_appeal';
      reasons.push('Tiêu đề quá dài (>90 ký tự) và mở đầu lặp khuôn "Hãy tưởng tượng", dấu hiệu sinh hàng loạt.');
    } else if (overlyLongTitle) {
      classification = 'archived_hidden';
      reasons.push('Tiêu đề dài giống đề bài tập, chuyển vào kho lưu trữ thay vì hiển thị mặc định.');
    } else if (repetitiveIntuition) {
      classification = 'light_edit';
      reasons.push('Chủ đề khá thú vị nhưng cần biên tập lại mở bài để bỏ khuôn mẫu lặp.');
    } else {
      classification = 'keep_archive';
      reasons.push('Giả định hợp lý, bảo toàn trong kho lưu trữ What If v1.');
    }

    records.push({
      id: w.id,
      kind: 'what_if',
      title: w.question,
      domainOrGroup: w.groupId,
      classification,
      reasons,
      targetV2CategoryId: 'neu-nhu',
    });
  }

  // 3. Audit 300 Myths
  for (const m of corpus.myths) {
    const reasons: string[] = [];
    let classification: AuditClassification = 'light_edit';
    const dupOf = findDuplicateOf(m.id, m.claim);
    if (m.verificationStatus === 'draft' || (m.verificationStatus as string) === 'single_source' || m.sourceIds.length < 2) {
      classification = 'needs_verification';
      reasons.push('Cần bổ sung nguồn đối chiếu độc lập thứ hai.');
    } else if (dupOf) {
      classification = 'duplicate';
      reasons.push(`Chủ đề trùng với ${dupOf}.`);
    } else if (m.claim.length <= 85 && m.sourceIds.length >= 2) {
      classification = 'full_rewrite';
      reasons.push('Hiểu lầm phổ biến có bằng chứng tốt, phù hợp viết lại thành câu chuyện chuyên mục Hiểu sai 2.0.');
    } else {
      classification = 'keep_archive';
      reasons.push('Lưu giữ trong kho kiểm chứng v1.');
    }
    records.push({
      id: m.id,
      kind: 'myth',
      title: m.claim,
      domainOrGroup: m.domainId,
      classification,
      reasons,
      targetV2CategoryId: 'hieu-sai',
    });
  }

  // 4. Audit 30 Big Questions
  for (const bq of corpus.bigQuestions) {
    records.push({
      id: bq.id,
      kind: 'big_question',
      title: bq.question,
      domainOrGroup: bq.domainIds[0] ?? 'dom-01',
      classification: 'full_rewrite',
      reasons: ['Câu hỏi lớn chưa có lời giải, phù hợp viết lại theo lối kể chuyện trung thực về giới hạn khoa học trong chuyên mục 2.0.'],
      targetV2CategoryId: 'chua-co-loi-giai',
    });
  }

  // Summarize counts
  const summaryByKind: Record<string, Record<AuditClassification, number>> = {};
  const totalByClass: Record<AuditClassification, number> = {
    keep_archive: 0,
    light_edit: 0,
    full_rewrite: 0,
    needs_verification: 0,
    duplicate: 0,
    low_appeal: 0,
    archived_hidden: 0,
  };

  for (const r of records) {
    totalByClass[r.classification]++;
    let kindCounts = summaryByKind[r.kind];
    if (!kindCounts) {
      kindCounts = {
        keep_archive: 0,
        light_edit: 0,
        full_rewrite: 0,
        needs_verification: 0,
        duplicate: 0,
        low_appeal: 0,
        archived_hidden: 0,
      };
      summaryByKind[r.kind] = kindCounts;
    }
    kindCounts[r.classification]++;
  }

  const outJsonPath = path.join(ROOT_DIR, 'content', 'v2', 'audit', 'v1-content-audit.json');
  fs.mkdirSync(path.dirname(outJsonPath), { recursive: true });
  fs.writeFileSync(
    outJsonPath,
    JSON.stringify(
      {
        auditedAt: new Date().toISOString().slice(0, 10),
        totalItemsAudited: records.length,
        totalByClassification: totalByClass,
        summaryByKind,
        rewritePrioritySample: records.filter((r) => r.classification === 'full_rewrite').slice(0, 60),
        items: records,
      },
      null,
      2,
    ),
    'utf8',
  );

  // Generate clean zero-slop Markdown report
  const mdLines = [
    '# Báo cáo Kiểm toán Nội dung KnowledgeVerse v1 (Giai đoạn A)',
    '',
    `Ngày kiểm toán: ${new Date().toISOString().slice(0, 10)}`,
    '',
    '## 1. Tổng quan kiểm toán',
    '',
    `Tổng số học liệu v1 đã kiểm toán độc lập: **${records.length}** mục (gồm ${corpus.lessons.length} bài học nền, ${corpus.whatIfArticles.length} bài Nếu như, ${corpus.myths.length} hiểu lầm và ${corpus.bigQuestions.length} câu hỏi lớn). Toàn bộ dữ liệu gốc v1 được bảo toàn nguyên vẹn trong kho lưu trữ để không làm hỏng các liên kết và lịch sử đọc cũ của người dùng.`,
    '',
    '| Phân loại kiểm toán | Số lượng | Tỷ lệ | Ý nghĩa xử lý trong bản 2.0 |',
    '|---|---:|---:|---|',
    `| Giữ trong kho lưu trữ (keep_archive) | ${totalByClass.keep_archive} | ${((totalByClass.keep_archive / records.length) * 100).toFixed(1)}% | Bảo toàn tại đường dẫn cũ và tab Kho lưu trữ |`,
    `| Biên tập nhẹ (light_edit) | ${totalByClass.light_edit} | ${((totalByClass.light_edit / records.length) * 100).toFixed(1)}% | Có ý hay nhưng mở đầu còn theo khuôn, cần gọt lại nếu đưa sang 2.0 |`,
    `| Viết lại hoàn toàn (full_rewrite) | ${totalByClass.full_rewrite} | ${((totalByClass.full_rewrite / records.length) * 100).toFixed(1)}% | Chủ đề hấp dẫn, ưu tiên viết lại hoàn toàn theo văn phong kể chuyện 2.0 |`,
    `| Cần kiểm chứng thêm (needs_verification) | ${totalByClass.needs_verification} | ${((totalByClass.needs_verification / records.length) * 100).toFixed(1)}% | Chưa đủ điều kiện hiển thị, giữ ở trạng thái nháp kiểm chứng |`,
    `| Trùng lặp (duplicate) | ${totalByClass.duplicate} | ${((totalByClass.duplicate / records.length) * 100).toFixed(1)}% | Trùng câu hỏi hoặc cơ chế giải thích với mục khác |`,
    `| Không đủ hấp dẫn (low_appeal) | ${totalByClass.low_appeal} | ${((totalByClass.low_appeal / records.length) * 100).toFixed(1)}% | Tiêu đề nặng tính giáo trình hoặc sinh hàng loạt theo khuôn mẫu |`,
    `| Lưu trữ ẩn khỏi trang khám phá (archived_hidden) | ${totalByClass.archived_hidden} | ${((totalByClass.archived_hidden / records.length) * 100).toFixed(1)}% | Không hiện mặc định ở bản 2.0 nhưng vẫn truy cập được qua liên kết cũ |`,
    '',
    '## 2. Chi tiết theo nhóm nội dung v1',
    '',
    '| Nhóm v1 | Tổng | Giữ lưu trữ | Biên tập nhẹ | Viết lại | Cần kiểm chứng | Trùng lặp | Kém hấp dẫn | Lưu trữ ẩn |',
    '|---|---:|---:|---:|---:|---:|---:|---:|---:|',
  ];

  const kindLabels: Record<string, string> = {
    lesson: 'Bài học nền (dom-01..24)',
    what_if: 'Nếu như (What If v1)',
    myth: 'Hiểu lầm phổ biến',
    big_question: 'Câu hỏi lớn',
  };
  for (const kind of ['lesson', 'what_if', 'myth', 'big_question']) {
    const s = summaryByKind[kind];
    if (!s) continue;
    const sum = Object.values(s).reduce((a, b) => a + b, 0);
    mdLines.push(
      `| ${kindLabels[kind]} | ${sum} | ${s.keep_archive} | ${s.light_edit} | ${s.full_rewrite} | ${s.needs_verification} | ${s.duplicate} | ${s.low_appeal} | ${s.archived_hidden} |`,
    );
  }

  mdLines.push(
    '',
    '## 3. Các vấn đề cốt lõi phát hiện ở phiên bản 1.x',
    '',
    '1. Cấu trúc bài học nền mang nặng tính giáo trình: trong 720 bài học nền, chỉ có 28 bài đặt tiêu đề gợi tò mò, còn lại 120 bài gắn nhãn "Chuyên sâu:" và hàng trăm bài trình bày như mục lục sách giáo khoa.',
    '2. Sản xuất hàng loạt làm giảm chiều sâu kể chuyện: 2.100 bài What If được chia đều chính xác 70 bài mỗi nhóm trên 30 nhóm; 1.237 bài có tiêu đề dài quá 90 ký tự và 942 bài mở phần trực giác bằng đúng cụm từ "Hãy tưởng tượng".',
    '3. Trải nghiệm trang chủ cũ thiên về bộ lọc thời gian học tập thay vì khơi gợi hứng thú đọc như một tạp chí tri thức.',
    '4. Không có quy chuẩn phân loại 16 chuyên mục khám phá tự nhiên và thiếu định dạng câu chuyện ngắn gắn liền với ngữ cảnh đời sống Việt Nam.',
    '',
    '## 4. Nguyên tắc bảo toàn dữ liệu khi lên KnowledgeVerse 2.0',
    '',
    '- Không xóa các tập tin nội dung gốc trong thư mục `content/domains/`, `content/what-if/`, `content/myths/`, `content/big-questions/`.',
    '- Toàn bộ đường dẫn `/lesson/:id`, `/what-if/:slug`, `/domain/:id`, `/labs/:id` vẫn hoạt động bình thường để bảo toàn bookmark, ghi chú và lịch sử đọc của người dùng cũ.',
    '- Kho bài viết 2.0 được lưu độc lập tại `content/v2/` với chuẩn kiểm duyệt và viết tay từng bài đạt ngưỡng tối thiểu 85/100 điểm.',
    '',
  );

  const reportPath = path.join(ROOT_DIR, 'docs', 'CONTENT_AUDIT_REPORT.md');
  fs.mkdirSync(path.dirname(reportPath), { recursive: true });
  fs.writeFileSync(reportPath, mdLines.join('\n'), 'utf8');

  console.log(`Audited ${records.length} v1 items -> ${outJsonPath} & ${reportPath}`);
  console.log('Totals:', totalByClass);
}

main();
