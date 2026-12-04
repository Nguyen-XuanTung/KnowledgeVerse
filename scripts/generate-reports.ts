import fs from 'node:fs';
import path from 'node:path';
import { SIMULATION_CATALOG } from '../src/simulations/catalog.ts';
import { loadCorpus, ROOT_DIR } from './lib/contentLoader.ts';

function main() {
  const corpus = loadCorpus();
  const benchPath = path.join(ROOT_DIR, 'docs', 'benchmarks', 'benchmark-results.json');
  const bench = fs.existsSync(benchPath) ? JSON.parse(fs.readFileSync(benchPath, 'utf8')) : null;

  const publishedLessons = corpus.lessons.filter((l) => l.verificationStatus !== 'draft' && l.verificationStatus !== 'withdrawn');
  const draftLessons = corpus.lessons.filter((l) => l.verificationStatus === 'draft');
  const deepDives = publishedLessons.filter((l) => l.isDeepDive);
  const statusCounts = new Map<string, number>();
  for (const l of corpus.lessons) {
    statusCounts.set(l.verificationStatus, (statusCounts.get(l.verificationStatus) ?? 0) + 1);
  }

  const photos = corpus.assets.filter((a) => a.mediaKind !== 'diagram_svg' && a.mediaKind !== 'chart_svg');
  const diagrams = corpus.assets.filter((a) => a.mediaKind === 'diagram_svg' || a.mediaKind === 'chart_svg');
  const assetUsageCount = publishedLessons.reduce((sum, l) => sum + new Set([l.heroAssetId, ...l.visualAssetIds]).size, 0);

  const availVideos = corpus.videos.filter((v) => v.availabilityStatus === 'available');
  const embedVideos = availVideos.filter((v) => v.embedStatus === 'embeddable');
  const extVideos = availVideos.filter((v) => v.embedStatus === 'external_only');

  const quantSims = SIMULATION_CATALOG.filter((s) => s.modelType === 'quantitative');
  const illusSims = SIMULATION_CATALOG.filter((s) => s.modelType === 'illustrative_model');

  // 1. CURRICULUM_MAP.md
  const domRows = corpus.domains.map((d) => {
    const brCount = corpus.branches.filter((b) => b.domainId === d.id).length;
    const lesCount = publishedLessons.filter((l) => l.domainId === d.id).length;
    const pathCount = corpus.paths.filter((p) => p.domainId === d.id).length;
    return `| ${d.order} | ${d.title} | ${brCount} | ${lesCount} | ${pathCount} |`;
  });
  fs.writeFileSync(
    path.join(ROOT_DIR, 'CURRICULUM_MAP.md'),
    [
      '# Bản đồ chương trình học KnowledgeVerse',
      '',
      `Tổng quan: ${corpus.domains.length} lĩnh vực, ${corpus.branches.length} nhánh kiến thức, ${publishedLessons.length} bài học xuất bản, ${corpus.paths.length} lộ trình học.`,
      '',
      '| STT | Lĩnh vực | Số nhánh | Số bài xuất bản | Lộ trình |',
      '| --- | --- | --- | --- | --- |',
      ...domRows,
      '',
    ].join('\n'),
    'utf8',
  );

  // 2. CONTENT_QUALITY_REPORT.md
  fs.writeFileSync(
    path.join(ROOT_DIR, 'CONTENT_QUALITY_REPORT.md'),
    [
      '# Báo cáo kiểm định chất lượng học liệu',
      '',
      'Các số liệu dưới đây được tổng hợp trực tiếp từ kho dữ liệu thực tế (không gộp khái niệm và không tính bản nháp vào nội dung xuất bản).',
      '',
      `- Tổng số bài học đã xuất bản (độc lập): ${publishedLessons.length}`,
      `- Bài chuyên sâu (Deep Dive): ${deepDives.length}`,
      `- Bài còn ở trạng thái nháp (draft): ${draftLessons.length}`,
      `- Số câu hỏi kiểm tra có căn cứ: ${corpus.quizzes.length}`,
      `- Số bài giải thích hiểu lầm (Myth vs Fact): ${corpus.myths.length}`,
      `- Số câu hỏi lớn (Big Questions): ${corpus.bigQuestions.length}`,
      `- Số dòng thời gian (Time Machine): ${corpus.timelines.length}`,
      `- Số bản đồ chuyên đề (World Explorer): ${corpus.maps.length}`,
      `- Số tuyên bố đã đối chiếu nguồn (Claim Verification): ${corpus.claims.length}`,
      `- Phân loại trạng thái kiểm chứng: ${Array.from(statusCounts.entries()).map(([k, v]) => `${k}: ${v}`).join(', ')}`,
      `- Số bản ghi được thẩm định bởi chuyên gia con người (human_reviewed): ${statusCounts.get('human_reviewed') ?? 0}`,
      '',
      '## Cổng kiểm định tự động đã chạy',
      '',
      '- Kiểm tra Zod schema cho toàn bộ 16 loại thực thể.',
      '- Kiểm tra tính toàn vẹn khóa ngoại (sourceId, assetId, videoId, lessonId, branchId) và phát hiện vòng lặp trên đồ thị tiên quyết.',
      '- Kiểm tra chống AI slop (cấm em-dash, en-dash, gạch nối lạm dụng, emoji, viết hoa kiểu tiếng Anh, cụm từ sáo rỗng, số liệu thiếu năm tham chiếu).',
      '- Kiểm tra độ tương đồng ngữ nghĩa bằng 4-gram Jaccard trên toàn bộ kho bài học.',
      '',
    ].join('\n'),
    'utf8',
  );

  // 3. MEDIA_COVERAGE_REPORT.md
  fs.writeFileSync(
    path.join(ROOT_DIR, 'MEDIA_COVERAGE_REPORT.md'),
    [
      '# Báo cáo tài nguyên hình ảnh và video',
      '',
      `- Ảnh tư liệu / khoa học / lịch sử duy nhất đã xác minh: ${photos.length}`,
      `- Sơ đồ vector SVG biên soạn nguyên bản: ${diagrams.length}`,
      `- Tổng tài nguyên hình ảnh duy nhất: ${corpus.assets.length}`,
      `- Tổng lượt gắn kết hình ảnh trong các bài học: ${assetUsageCount}`,
      `- Tổng số video trong danh mục kiểm định: ${corpus.videos.length}`,
      `- Video còn hoạt động (oEmbed HTTP 200): ${availVideos.length}`,
      `- Video hỗ trợ nhúng tăng cường quyền riêng tư (youtube-nocookie): ${embedVideos.length}`,
      `- Video chỉ mở liên kết ngoài: ${extVideos.length}`,
      '',
    ].join('\n'),
    'utf8',
  );

  // 4. SOURCE_AND_LICENSE_REPORT.md
  const licCounts = new Map<string, number>();
  for (const a of corpus.assets) licCounts.set(a.license, (licCounts.get(a.license) ?? 0) + 1);
  fs.writeFileSync(
    path.join(ROOT_DIR, 'SOURCE_AND_LICENSE_REPORT.md'),
    [
      '# Báo cáo nguồn học thuật và bản quyền',
      '',
      `- Tổng số nguồn học thuật / cơ quan chính thức đã đăng ký: ${corpus.sources.length}`,
      `- Phân bố giấy phép tài nguyên hình ảnh xuất bản: ${Array.from(licCounts.entries()).map(([k, v]) => `${k}: ${v}`).join(', ')}`,
      '- Tài nguyên phi thương mại (NC) hoặc chưa rõ bản quyền bị loại khỏi kho xuất bản mặc định.',
      '- Bản quyền mã nguồn và nội dung biên soạn thuộc tác giả dự án; chi tiết tách biệt giấy phép được ghi tại `CONTENT_LICENSES.md` và `THIRD_PARTY_NOTICES.md`.',
      '',
    ].join('\n'),
    'utf8',
  );

  // 5. SIMULATION_VALIDATION_REPORT.md
  fs.writeFileSync(
    path.join(ROOT_DIR, 'SIMULATION_VALIDATION_REPORT.md'),
    [
      '# Báo cáo kiểm thử 60 phòng thí nghiệm tương tác',
      '',
      `- Tổng số mô phỏng hoạt động: ${SIMULATION_CATALOG.length}`,
      `- Mô hình định lượng có phương trình: ${quantSims.length}`,
      `- Mô hình minh họa cơ chế: ${illusSims.length}`,
      '- Kiểm tra trường hợp chuẩn trong Vitest (`tests/unit/simulations.test.ts`): Định luật Ohm, Giãn nở thời gian tương đối tính (v = 0.866c), Phản xạ toàn phần Snell, Nghịch lý sinh nhật (n = 23 đạt 50.73% và lặp lại đúng theo random seed), Lãi kép, Phương trình trao đổi MV = PY, Hệ nhị phân 8-bit, Cổng logic XOR.',
      ...(bench ? [`- Thời gian tính toán trung bình mỗi khung hình: ${bench.simulations.avgFrameMs} ms (tối đa ${bench.simulations.maxFrameMs} ms).`] : []),
      '',
    ].join('\n'),
    'utf8',
  );

  console.log('Generated dynamic reports from verified corpus data.');
}

main();
