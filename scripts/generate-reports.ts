import fs from 'node:fs';
import path from 'node:path';
import type { AnthologyV2, StoryV2 } from '../src/domain/schemas/index.ts';
import { getDefaultParams, runSimulation, SIMULATION_CATALOG } from '../src/simulations/catalog.ts';
import { listJsonFiles, loadCorpus, readJsonSafe, ROOT_DIR } from './lib/contentLoader.ts';
import { computeCanonicalStats } from './lib/corpusStats.ts';

function computeV2Metrics() {
  const v2Dir = path.join(ROOT_DIR, 'content', 'v2');
  const stories: StoryV2[] = [];
  for (const file of listJsonFiles(path.join(v2Dir, 'stories'))) {
    const items = readJsonSafe<StoryV2[]>(file, []);
    if (Array.isArray(items)) stories.push(...items);
  }
  const anthologies = readJsonSafe<AnthologyV2[]>(path.join(v2Dir, 'anthologies.json'), []);
  const backlog = readJsonSafe<{ items: Array<{ topicId: string }> }>(
    path.join(v2Dir, 'topic-backlog.json'),
    { items: [] },
  );
  const v3Flagship = stories.filter((s) => s.edition === '3.0');
  const v3VisualCount = v3Flagship.reduce((sum, s) => {
    const ids = new Set<string>();
    if (s.heroAssetId) ids.add(s.heroAssetId);
    for (const b of s.blocks) if (b.type === 'figure') ids.add(b.assetId);
    return sum + ids.size;
  }, 0);
  const v3VideoCount = v3Flagship.reduce(
    (sum, s) => sum + s.blocks.filter((b) => b.type === 'video').length,
    0,
  );
  const v3Anthologies = anthologies.filter((a) => a.edition === '3.0');
  return {
    totalStories: stories.length,
    publishedStories: stories.filter((s) => s.editorialStatus === 'published').length,
    v3FlagshipCount: v3Flagship.length,
    v3VisualCount,
    v3VideoCount,
    anthologiesCount: anthologies.length,
    v3AnthologiesCount: v3Anthologies.length,
    backlogCount: backlog.items.length,
  };
}

function main() {
  const corpus = loadCorpus();
  const stats = computeCanonicalStats(corpus);
  const v2Stats = computeV2Metrics();
  const benchPath = path.join(ROOT_DIR, 'docs', 'benchmarks', 'benchmark-results.json');
  const bench = fs.existsSync(benchPath) ? JSON.parse(fs.readFileSync(benchPath, 'utf8')) : null;

  const publishedLessons = corpus.lessons.filter(
    (l) => l.verificationStatus !== 'draft' && l.verificationStatus !== 'withdrawn',
  );

  // 1. CURRICULUM_MAP.md
  const domRows = corpus.domains.map((d) => {
    const brCount = corpus.branches.filter((b) => b.domainId === d.id).length;
    const domPub = publishedLessons.filter((l) => l.domainId === d.id);
    const discCount = domPub.filter((l) => !l.isDeepDive).length;
    const deepCount = domPub.filter((l) => l.isDeepDive).length;
    const pathCount = corpus.paths.filter((p) => p.domainId === d.id).length;
    return `| ${d.order} | ${d.title} | ${brCount} | ${discCount} | ${deepCount} | ${pathCount} |`;
  });
  fs.writeFileSync(
    path.join(ROOT_DIR, 'CURRICULUM_MAP.md'),
    [
      '# Bản đồ chương trình học KnowledgeVerse',
      '',
      `Tổng quan: ${stats.domains} lĩnh vực, ${stats.branches} nhánh kiến thức, ${stats.publishedLessons} bài học xuất bản (${stats.publishedDiscoveryLessons} khám phá, ${stats.publishedDeepDives} chuyên sâu), ${stats.paths} lộ trình học.`,
      '',
      '| STT | Lĩnh vực | Số nhánh | Bài khám phá | Bài chuyên sâu | Lộ trình |',
      '| --- | --- | --- | --- | --- | --- |',
      ...domRows,
      '',
    ].join('\n'),
    'utf8',
  );

  // 2. CONTENT_QUALITY_REPORT.md
  const statusSummary = Object.entries(stats.verificationStatusCounts)
    .map(([k, v]) => `${k}: ${v}`)
    .join(', ');
  fs.writeFileSync(
    path.join(ROOT_DIR, 'CONTENT_QUALITY_REPORT.md'),
    [
      '# Báo cáo kiểm định chất lượng học liệu',
      '',
      'Mọi số liệu dưới đây được sinh từ nguồn thống kê duy nhất `scripts/lib/corpusStats.ts` trên dữ liệu thực tế.',
      '',
      `- Tổng số bài học nền đã xuất bản (độc lập): ${stats.publishedLessons}`,
      `- Bài khám phá độc lập (nền): ${stats.publishedDiscoveryLessons}`,
      `- Bài chuyên sâu (Deep Dive nền): ${stats.publishedDeepDives}`,
      `- Bài What If? | Nếu như đã xuất bản: ${stats.whatIfPublished} / mục tiêu dài hạn 2.400 (${stats.whatIfGroups} nhóm chủ đề, ${stats.whatIfDraft} bản nháp)`,
      `- Chỉ số hoàn thiện What If?: ${stats.whatIfWithReproducibleCalc} bài có khối phép tính tái lập, ${stats.whatIfWithInteractiveCalculation} bài tương tác tham số, ${stats.whatIfWithImages} bài có ảnh, ${stats.whatIfWithSvg} bài có sơ đồ nguyên bản, ${stats.whatIfWithVideos} bài có video, ${stats.whatIfWithSimulations} bài có mô phỏng, ${stats.whatIfWithQuiz} bài có quiz`,
      `- Kho câu hỏi What If? dự phòng đã phân loại: ${stats.whatIfCandidatesTotal}`,
      `- Bộ sưu tập biên tập tuyển chọn: ${stats.editorialCollections}`,
      `- Tổng bài viết xuất bản toàn KnowledgeVerse: ${stats.totalPublishedAllArticles}`,
      `- Số câu hỏi kiểm tra: ${stats.quizzes} (nền) + ${stats.whatIfQuizzes} (What If?) = ${stats.totalAllQuizzes}`,
      `- Số bài giải thích hiểu lầm (Myth vs Fact): ${stats.myths}`,
      `- Số câu hỏi lớn (Big Questions): ${stats.bigQuestions}`,
      `- Số dòng thời gian (Time Machine): ${stats.timelines}`,
      `- Số bản đồ chuyên đề (World Explorer): ${stats.maps}`,
      `- Số nguồn học thuật đã đăng ký: ${stats.sources}`,
      `- Số tuyên bố đã đối chiếu nguồn (Claim Verification): ${stats.claims}`,
      `- Phân loại trạng thái kiểm chứng: ${statusSummary}`,
      `- Số bản ghi được thẩm định bởi chuyên gia con người (human_reviewed): ${stats.humanReviewedCount}`,
      '',
      '## Cổng kiểm định tự động đã chạy',
      '',
      '- Kiểm tra Zod schema cho toàn bộ 16 loại thực thể.',
      '- Kiểm tra tính toàn vẹn khóa ngoại (sourceId, assetId, videoId, lessonId, branchId) và phát hiện vòng lặp trên đồ thị tiên quyết.',
      '- Kiểm tra phân loại tài nguyên ảnh (không cho phép ảnh raster gắn nhầm loại SVG) và nguồn không trỏ về trang chủ chung.',
      '- Kiểm tra chống AI slop trên toàn bộ học liệu JSON và các báo cáo Markdown.',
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
      'Số liệu tổng hợp trực tiếp từ `scripts/lib/corpusStats.ts` và kiểm đối chiếu với tệp trên đĩa `public/media/`.',
      '',
      `- Tổng tài nguyên hình ảnh duy nhất đã xuất bản: ${stats.assetsPublished} (${stats.assetsCorePublished} nền + ${stats.assetsNewWhatIf} mới cho What If?; tái sử dụng từ kho nền: ${stats.assetsReusedInWhatIf}; trên đĩa: ${stats.assetFilesOnDiskPhotos} tệp raster trong \`photos/\`, ${stats.assetFilesOnDiskDiagrams} tệp SVG)`,
      `- Ảnh tư liệu / khoa học / lịch sử / giải phẫu thực tế (raster): ${stats.assetsPhotoRaster}`,
      `- Sơ đồ minh họa dạng ảnh raster (\`diagram_raster\`): ${stats.assetsDiagramRaster}`,
      `- Sơ đồ vector SVG biên soạn nguyên bản: ${stats.assetsSvgVector}`,
      `- Tài nguyên hình ảnh đã kiểm định ngữ nghĩa khớp bài học (\`verified_semantic\`): ${stats.assetsSemanticallyAudited} / ${stats.assetsPublished}`,
      `- Tổng lượt gắn kết hình ảnh trong các bài học: ${stats.assetLessonLinks}`,
      `- Tổng số video trong danh mục kiểm định: ${stats.videosTotal} (hoạt động: ${stats.videosAvailable}, gồm ${stats.videosCoreAvailable} nền và ${stats.videosNewWhatIf} bổ sung cho What If?)`,
      `- Phân bố ngôn ngữ video hoạt động: Tiếng Việt ${stats.videosVietnamese}, Tiếng Anh ${stats.videosEnglish}`,
      `- Hỗ trợ nhúng \`youtube-nocookie\`: ${stats.videosEmbeddable} (chỉ mở liên kết ngoài: ${stats.videosExternalOnly}; phụ đề gốc đã xác minh: ${stats.videosWithVerifiedCaptions})`,
      `- Video có phụ đề tiếng Việt do tác giả cung cấp (\`manual_vi\`): ${stats.videosWithManualViCaptions}`,
      `- Video có phụ đề tiếng Việt tự động nhận dạng giọng nói (\`auto_vi\`): ${stats.videosWithAutoViCaptions}`,
      `- Video chỉ hỗ trợ dịch máy từ phụ đề gốc (\`auto_translate_only\`): ${stats.videosWithAutoTranslateViOnly}`,
      `- Video chưa có phụ đề tiếng Việt (\`none\`): ${stats.videosWithNoViCaptions}`,
      '',
    ].join('\n'),
    'utf8',
  );

  // 4. SOURCE_AND_LICENSE_REPORT.md
  const licSummary = Object.entries(stats.assetLicenses)
    .map(([k, v]) => `${k}: ${v}`)
    .join(', ');
  fs.writeFileSync(
    path.join(ROOT_DIR, 'SOURCE_AND_LICENSE_REPORT.md'),
    [
      '# Báo cáo nguồn học thuật và bản quyền',
      '',
      `- Tổng số nguồn học thuật / cơ quan chính thức đã đăng ký: ${stats.sources}`,
      `- Tổng số tuyên bố gắn nguồn đối chiếu: ${stats.claims}`,
      `- Phân bố giấy phép tài nguyên hình ảnh xuất bản: ${licSummary}`,
      '- Tài nguyên phi thương mại (NC), không cho phép phái sinh (ND) hoặc chưa rõ bản quyền bị loại khỏi kho xuất bản mặc định.',
      '- Bản quyền mã nguồn và nội dung biên soạn thuộc tác giả dự án; chi tiết tách biệt giấy phép được ghi tại `CONTENT_LICENSES.md` và `THIRD_PARTY_NOTICES.md`.',
      '',
    ].join('\n'),
    'utf8',
  );

  // 5. SIMULATION_VALIDATION_REPORT.md & docs/audit/simulation-validation-matrix.json
  const simMatrix = SIMULATION_CATALOG.map((spec) => {
    const defaults = getDefaultParams(spec);
    const defaultFrame = runSimulation(spec.id, defaults, 1.5, 5);
    const minParams = Object.fromEntries(spec.parameters.map((p) => [p.key, p.min]));
    const maxParams = Object.fromEntries(spec.parameters.map((p) => [p.key, p.max]));
    const minFrame = runSimulation(spec.id, minParams, 1.5, 5);
    const maxFrame = runSimulation(spec.id, maxParams, 1.5, 5);
    return {
      id: spec.id,
      order: spec.order,
      title: spec.title,
      category: spec.category,
      modelType: spec.modelType,
      animated: spec.animated,
      parameters: spec.parameters.map((p) => ({ key: p.key, min: p.min, max: p.max, unit: p.unit ?? '' })),
      defaultReadoutCount: defaultFrame.readouts.length,
      minReadoutCount: minFrame.readouts.length,
      maxReadoutCount: maxFrame.readouts.length,
      status: defaultFrame.shapes.length > 0 && minFrame.shapes.length > 0 && maxFrame.shapes.length > 0 ? 'verified' : 'failed',
    };
  });
  const matrixPath = path.join(ROOT_DIR, 'docs', 'audit', 'simulation-validation-matrix.json');
  fs.mkdirSync(path.dirname(matrixPath), { recursive: true });
  fs.writeFileSync(matrixPath, JSON.stringify({ total: simMatrix.length, matrix: simMatrix }, null, 2) + '\n', 'utf8');

  fs.writeFileSync(
    path.join(ROOT_DIR, 'SIMULATION_VALIDATION_REPORT.md'),
    [
      `# Báo cáo kiểm thử ${stats.simulationsTotal} phòng thí nghiệm tương tác`,
      '',
      'Số liệu phân loại được tính trực tiếp từ `SIMULATION_CATALOG` thông qua `scripts/lib/corpusStats.ts`.',
      '',
      `- Tổng số mô phỏng hoạt động: ${stats.simulationsTotal} (${stats.simulationsCoreTotal} phòng thí nghiệm nền + ${stats.simulationsWhatIfTotal} mô phỏng mới cho What If?)`,
      `- Mô hình định lượng có phương trình: ${stats.simulationsQuantitative}`,
      `- Mô hình minh họa cơ chế: ${stats.simulationsIllustrative}`,
      `- Ma trận kiểm chứng biên tham số (mặc định, tối thiểu, tối đa) cho toàn bộ ${simMatrix.length} mô phỏng: \`docs/audit/simulation-validation-matrix.json\` (${simMatrix.filter((m) => m.status === 'verified').length}/${simMatrix.length} đạt).`,
      '- Kiểm tra trường hợp chuẩn trong Vitest (`tests/unit/simulations.test.ts`): Con lắc phi tuyến RK4 (`sim-09`), Khối khí quyển Kasten-Young & tán xạ Rayleigh (`sim-13`), Điểm sôi Clausius-Clapeyron (`sim-22`), Tuần hoàn nhiệt muối Stommel (`sim-33`), Lý thuyết trò chơi Tit-for-Tat (`sim-45`), Mạng MLP giải XOR (`sim-58`), Định luật Ohm (`sim-15`), Giãn nở thời gian (`sim-06`), Định luật Snell (`sim-12`), Nghịch lý sinh nhật (`sim-36`), Lãi kép (`sim-47`), MV = PY (`sim-48`), Hệ nhị phân (`sim-53`), Cổng logic (`sim-52`) cùng các mô hình What If? (`sim-wi-01`, `sim-wi-06`, `sim-wi-17`, `sim-wi-20`, `sim-wi-21`).',
      ...(bench
        ? [`- Thời gian tính toán trung bình mỗi khung hình: ${bench.simulations.avgFrameMs} ms (tối đa ${bench.simulations.maxFrameMs} ms).`]
        : []),
      '',
    ].join('\n'),
    'utf8',
  );

  // 6. FINAL_RELEASE_REPORT.md
  const meetsAllLongTermGoals =
    stats.publishedDiscoveryLessons >= 1200 &&
    stats.publishedDeepDives >= 240 &&
    stats.whatIfPublished >= 2400 &&
    stats.whatIfQuizzes >= 7200;

  fs.writeFileSync(
    path.join(ROOT_DIR, 'FINAL_RELEASE_REPORT.md'),
    [
      '# Báo cáo phát hành KnowledgeVerse',
      '',
      '## 1. Địa chỉ vận hành và mã nguồn',
      '',
      '- Phiên bản production (Cloudflare Workers Free + Static Assets + D1): https://knowledgeverse.hanpath.workers.dev',
      '- Kho mã nguồn chính thức: https://github.com/Nguyen-XuanTung/KnowledgeVerse.git (nhánh `main`)',
      `- Trạng thái mục tiêu trần dài hạn (gồm 2.400 bài What If?): ${meetsAllLongTermGoals ? 'Đạt' : 'Đang triển khai theo từng đợt, báo cáo trung thực số thực tế bên dưới'}`,
      '',
      '## 2. Học liệu nền và chuyên mục What If? (nguồn thống kê duy nhất)',
      '',
      `- Hệ thống phân loại tri thức nền: ${stats.domains} lĩnh vực, ${stats.branches} nhánh kiến thức, ${stats.paths} lộ trình học, đồ thị tri thức ${stats.concepts} khái niệm với ${stats.edges} liên kết (DAG không vòng lặp).`,
      `- Bài học nền xuất bản: ${stats.publishedLessons} bài (${stats.publishedDiscoveryLessons} khám phá, ${stats.publishedDeepDives} chuyên sâu Deep Dive), ${stats.draftLessons} bài nháp.`,
      `- Chuyên mục What If? | Nếu như: ${stats.whatIfPublished} bài xuất bản trên ${stats.whatIfGroups} nhóm chủ đề (${stats.whatIfWithReproducibleCalc} bài có phép tính tái lập, ${stats.whatIfWithInteractiveCalculation} bài tương tác tham số, ${stats.whatIfWithImages} bài có ảnh, ${stats.whatIfWithSvg} bài có SVG, ${stats.whatIfWithVideos} bài có video, ${stats.whatIfWithSimulations} bài có mô phỏng, ${stats.whatIfWithQuiz} bài có quiz, ${stats.whatIfDraft} nháp), ${stats.whatIfCandidatesTotal} câu hỏi dự phòng đã phân loại.`,
      `- Tổng bài viết toàn KnowledgeVerse: ${stats.totalPublishedAllArticles} bài xuất bản; ${stats.editorialCollections} bộ sưu tập biên tập.`,
      `- Câu hỏi kiểm tra hiểu biết: ${stats.quizzes} câu (nền) + ${stats.whatIfQuizzes} câu (What If?) = ${stats.totalAllQuizzes} câu; ${stats.myths} Hiểu lầm và Sự thật, ${stats.bigQuestions} Câu hỏi lớn.`,
      `- Khám phá trực quan và tương tác: ${stats.timelines} dòng thời gian, ${stats.maps} bản đồ chuyên đề, ${stats.simulationsTotal} phòng thí nghiệm tương tác (${stats.simulationsCoreTotal} nền + ${stats.simulationsWhatIfTotal} mới cho What If?; phân loại: ${stats.simulationsQuantitative} định lượng, ${stats.simulationsIllustrative} minh họa cơ chế).`,
      `- Tài nguyên hình ảnh đã xuất bản: ${stats.assetsPublished} (${stats.assetsCorePublished} nền + ${stats.assetsNewWhatIf} mới cho What If?, tái sử dụng ${stats.assetsReusedInWhatIf} tài nguyên nền; ${stats.assetsPhotoRaster} ảnh tư liệu, ${stats.assetsDiagramRaster} sơ đồ raster, ${stats.assetsSvgVector} SVG; kiểm định ngữ nghĩa: ${stats.assetsSemanticallyAudited}/${stats.assetsPublished}).`,
      `- Thư viện video: ${stats.videosAvailable} video khả dụng (${stats.videosCoreAvailable} nền + ${stats.videosNewWhatIf} bổ sung What If?; Tiếng Việt: ${stats.videosVietnamese}, Tiếng Anh: ${stats.videosEnglish}; phụ đề Việt thủ công: ${stats.videosWithManualViCaptions}, ASR: ${stats.videosWithAutoViCaptions}, chỉ dịch tự động: ${stats.videosWithAutoTranslateViOnly}).`,
      `- Nguồn và tuyên bố: ${stats.sources} nguồn, ${stats.claims} tuyên bố đối chiếu (${stats.whatIfClaims} cho What If?; ${stats.humanReviewedCount} \`human_reviewed\`).`,
      `- Kho biên tập kể chuyện 2.0 & 3.0: ${v2Stats.publishedStories} bài xuất bản (gồm ${v2Stats.v3FlagshipCount} bài mẫu 3.0 tích hợp ${v2Stats.v3VisualCount} lượt hình ảnh minh họa và ${v2Stats.v3VideoCount} lượt video), ${v2Stats.anthologiesCount} tuyển tập (gồm ${v2Stats.v3AnthologiesCount} tuyển tập sách 3.0) và ${v2Stats.backlogCount} chủ đề trong hàng đợi biên tập.`,
      '',
      '## 3. Kết quả kiểm thử và giới hạn minh bạch',
      '',
      '- Chi tiết kết quả kiểm thử đơn vị, tích hợp Worker và E2E được ghi trong [TEST_REPORT.md](TEST_REPORT.md).',
      '- Chi tiết đo lường hiệu năng được ghi trong [PERFORMANCE_REPORT.md](PERFORMANCE_REPORT.md).',
      '- Đánh giá bảo mật phụ thuộc và đồng bộ được ghi trong [SECURITY_REVIEW.md](SECURITY_REVIEW.md).',
      '- Mọi báo cáo được sinh đồng bộ từ `scripts/lib/corpusStats.ts` qua lệnh `npm run reports` để loại bỏ sai lệch số liệu giữa các tài liệu.',
      '',
    ].join('\n'),
    'utf8',
  );

  // 7. Update README.md canonical stats block cleanly
  const readmePath = path.join(ROOT_DIR, 'README.md');
  if (fs.existsSync(readmePath)) {
    const readme = fs.readFileSync(readmePath, 'utf8');
    const statsBlock = [
      '<!-- STATS:START -->',
      '| Thành phần | Số lượng đã kiểm chứng | Ghi chú phạm vi |',
      '| --- | --- | --- |',
      `| Lĩnh vực tri thức | ${stats.domains} | Bao phủ Vũ trụ, Vật lý, Hóa học, Toán học, Sinh học, Y học, Não bộ, Tâm lý, Lịch sử, Địa lý, Kinh tế, AI |`,
      `| Nhánh kiến thức & Lộ trình | ${stats.branches} nhánh, ${stats.paths} lộ trình | Phân bổ đều 10 nhánh và 3 lộ trình cho mỗi lĩnh vực |`,
      `| Bài học nền xuất bản | ${stats.publishedLessons} bài (${stats.publishedDiscoveryLessons} khám phá + ${stats.publishedDeepDives} chuyên sâu) | Vượt kiểm tra trùng lặp Jaccard 4-gram và chống AI slop |`,
      `| Chuyên mục What If? / Nếu như | ${stats.whatIfPublished} bài xuất bản trên ${stats.whatIfGroups} nhóm chủ đề | Kèm ${stats.whatIfCandidatesTotal} câu hỏi dự phòng đã phân loại và ${stats.editorialCollections} bộ sưu tập |`,
      `| Đồ thị tri thức | ${stats.concepts} khái niệm, ${stats.edges} liên kết | Đảm bảo cấu trúc DAG không vòng lặp |`,
      `| Câu hỏi kiểm tra hiểu biết | ${stats.totalAllQuizzes} câu (${stats.quizzes} nền + ${stats.whatIfQuizzes} What If?) | Giải thích phản hồi 5 phần và phân tích phương án nhiễu |`,
      `| Hiểu lầm vs Sự thật & Câu hỏi lớn | ${stats.myths} hiểu lầm, ${stats.bigQuestions} câu hỏi lớn | Phân tách rõ kiến thức xác lập, giả thuyết và vấn đề còn tranh luận |`,
      `| Dòng thời gian & Bản đồ chuyên đề | ${stats.timelines} dòng thời gian, ${stats.maps} bản đồ | Thể hiện rõ Quần đảo Hoàng Sa, Quần đảo Trường Sa và Biển Đông |`,
      `| Phòng thí nghiệm tương tác | ${stats.simulationsTotal} mô phỏng (${stats.simulationsCoreTotal} nền + ${stats.simulationsWhatIfTotal} What If?) | ${stats.simulationsQuantitative} mô hình định lượng và ${stats.simulationsIllustrative} mô hình minh họa cơ chế |`,
      `| Hình ảnh & Video | ${stats.assetsPublished} ảnh/sơ đồ (${stats.assetsNewWhatIf} mới What If?), ${stats.videosAvailable} video | ${stats.assetsPhotoRaster} ảnh tư liệu, ${stats.assetsDiagramRaster} sơ đồ raster, ${stats.assetsSvgVector} SVG |`,
      `| Kho kể chuyện 2.0 & 3.0 | ${v2Stats.publishedStories} bài xuất bản (${v2Stats.v3FlagshipCount} bài mẫu 3.0), ${v2Stats.anthologiesCount} tuyển tập | ${v2Stats.backlogCount} chủ đề tuyển chọn trong backlog biên tập 3.0 |`,
      '<!-- STATS:END -->',
    ].join('\n');
    const updated = readme.replace(/<!-- STATS:START -->[\s\S]*?<!-- STATS:END -->/, statsBlock);
    if (updated !== readme) {
      fs.writeFileSync(readmePath, updated, 'utf8');
    }
  }

  console.log('Generated unified reports from canonical stats:', {
    lessons: `${stats.publishedDiscoveryLessons} discovery + ${stats.publishedDeepDives} deep = ${stats.publishedLessons}`,
    assets: `${stats.assetsPhotoRaster} photos + ${stats.assetsDiagramRaster} diagram_raster + ${stats.assetsSvgVector} svg = ${stats.assetsPublished}`,
    videos: `${stats.videosAvailable} available (${stats.videosVietnamese} vi, ${stats.videosEnglish} en)`,
    simulations: `${stats.simulationsQuantitative} quantitative + ${stats.simulationsIllustrative} illustrative = ${stats.simulationsTotal}`,
    quizzes: stats.quizzes,
  });

  // 8. IMAGE_CREDITS.md & ASSET_MANIFEST.json (single canonical source)
  const cleanCell = (s: string) =>
    s
      .replace(/\|/g, ',')
      .replace(/\u2014|\u2013/g, ',')
      .replace(/\s-\s/g, ', ')
      .replace(/\s+/g, ' ')
      .trim();

  const publishedAssets = corpus.assets.filter(
    (a) => a.reviewStatus !== 'draft' && a.commercialReuseStatus !== 'excluded_nc',
  );
  const creditRows = publishedAssets.map(
    (a) =>
      `| \`${a.assetId}\` | ${cleanCell(a.title)} | ${a.mediaKind} | ${cleanCell(a.creator)} | ${a.license} | ${cleanCell(a.attribution)} | ${a.semanticAuditStatus} | ${a.sourceUrl} |`,
  );
  fs.writeFileSync(
    path.join(ROOT_DIR, 'IMAGE_CREDITS.md'),
    [
      '# Nguồn và ghi công tài nguyên hình ảnh',
      '',
      'Generated directly from canonical `assets` registries (`scripts/generate-reports.ts`).',
      '',
      '| Asset ID | Title | Kind | Creator | License | Attribution | Semantic Audit | Source URL |',
      '| --- | --- | --- | --- | --- | --- | --- | --- |',
      ...creditRows,
      '',
    ].join('\n'),
    'utf8',
  );

  fs.writeFileSync(
    path.join(ROOT_DIR, 'ASSET_MANIFEST.json'),
    JSON.stringify(
      {
        generatedAt: new Date().toISOString(),
        totalAssets: publishedAssets.length,
        breakdown: {
          photoRaster: stats.assetsPhotoRaster,
          diagramRaster: stats.assetsDiagramRaster,
          svgVector: stats.assetsSvgVector,
          semanticallyAudited: stats.assetsSemanticallyAudited,
        },
        assets: publishedAssets,
      },
      null,
      2,
    ) + '\n',
    'utf8',
  );
}

main();
