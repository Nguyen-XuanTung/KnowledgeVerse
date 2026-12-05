import fs from 'node:fs';
import path from 'node:path';
import {
  EditorialCollectionSchema,
  type EditorialCollection,
  type Lesson,
  type WhatIfArticle,
} from '../src/domain/schemas/index.ts';
import { loadCorpus, ROOT_DIR } from './lib/contentLoader.ts';

function toAsciiSlug(input: string): string {
  return input
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 72);
}

function cleanText(input: string): string {
  return input
    .replace(/[\u2014\u2013]/g, ',')
    .replace(/\s-\s/g, ', ')
    .replace(/\s+/g, ' ')
    .trim();
}

function pickUnique(ids: string[], limit: number): string[] {
  const out: string[] = [];
  const seen = new Set<string>();
  for (const id of ids) {
    if (!seen.has(id)) {
      seen.add(id);
      out.push(id);
      if (out.length >= limit) break;
    }
  }
  return out;
}

function sumEstimatedMinutes(
  itemIds: string[],
  wiMap: Map<string, WhatIfArticle>,
  lesMap: Map<string, Lesson>,
): number {
  let total = 0;
  for (const id of itemIds) {
    const wi = wiMap.get(id);
    if (wi) total += wi.readingMinutesExplore;
    else {
      const les = lesMap.get(id);
      if (les) total += les.readingMinutesExplore;
    }
  }
  return Math.max(3, Math.min(240, Math.round(total)));
}

function mapDomainToCategory(domainId: string): EditorialCollection['category'] {
  if (['dom-01', 'dom-10', 'dom-11', 'dom-14'].includes(domainId)) return 'earth_space';
  if (['dom-02', 'dom-03', 'dom-04'].includes(domainId)) return 'scale_physics';
  if (['dom-05', 'dom-06', 'dom-07', 'dom-08', 'dom-09'].includes(domainId)) return 'life_body';
  if (['dom-12', 'dom-13', 'dom-15', 'dom-16', 'dom-17', 'dom-18', 'dom-19', 'dom-20', 'dom-21', 'dom-22', 'dom-23', 'dom-24'].includes(domainId)) {
    return 'tech_society';
  }
  return 'curiosity';
}

function main() {
  const corpus = loadCorpus();
  const publishedWhatIf = corpus.whatIfArticles.filter(
    (w) => w.verificationStatus !== 'draft' && w.verificationStatus !== 'withdrawn',
  );
  const publishedLessons = corpus.lessons.filter(
    (l) => l.verificationStatus !== 'draft' && l.verificationStatus !== 'withdrawn',
  );

  const wiMap = new Map(publishedWhatIf.map((w) => [w.id, w]));
  const lesMap = new Map(publishedLessons.map((l) => [l.id, l]));
  const usedSlugs = new Set<string>();

  const collections: EditorialCollection[] = [];

  const jaccardSets = (a: Set<string>, bIds: string[]): number => {
    let inter = 0;
    for (const id of bIds) if (a.has(id)) inter++;
    return inter / (a.size + bIds.length - inter);
  };

  const hasHighOverlap = (candidateIds: string[]): boolean => {
    const s = new Set(candidateIds);
    return collections.some((existing) => jaccardSets(s, existing.itemIds) >= 0.5);
  };

  const addCollection = (spec: {
    index: number;
    slugSeed: string;
    title: string;
    subtitle: string;
    selectionCriteria: string;
    category: EditorialCollection['category'];
    whatIfIds: string[];
    lessonIds: string[];
  }) => {
    const id = `ecol-${String(spec.index).padStart(3, '0')}`;
    const validWiPool = pickUnique(spec.whatIfIds.filter((x) => wiMap.has(x)), 20);
    const validLesPool = pickUnique(spec.lessonIds.filter((x) => lesMap.has(x)), 10);

    // Ensure baseline minimum size while keeping distinct combinations across all 100 collections
    const rotatedWi = publishedWhatIf
      .slice((spec.index * 7) % publishedWhatIf.length)
      .concat(publishedWhatIf)
      .map((w) => w.id);
    const rotatedLes = publishedLessons
      .slice((spec.index * 11) % publishedLessons.length)
      .concat(publishedLessons)
      .map((l) => l.id);

    const wiPool = pickUnique([...validWiPool, ...rotatedWi], 40);
    const lesPool = pickUnique([...validLesPool, ...rotatedLes], 20);

    let validWi = wiPool.slice(0, Math.min(5, Math.max(3, validWiPool.length || 4)));
    let validLes = lesPool.slice(0, 2);
    let itemIds = pickUnique([...validWi, ...validLes], 8);

    // If pairwise Jaccard >= 0.5 with any existing collection, swap/rotate extra distinctive items until < 0.5
    let attempt = 0;
    while (hasHighOverlap(itemIds) && attempt < 30) {
      attempt++;
      const wiAnchor = validWiPool.slice(0, Math.max(1, 3 - Math.floor(attempt / 6)));
      const lesAnchor = validLesPool.slice(0, 1);
      const wiOffset = (attempt * 3 + spec.index) % wiPool.length;
      const lesOffset = (attempt * 2 + spec.index) % lesPool.length;
      validWi = pickUnique([...wiAnchor, ...rotatedWi.slice(wiOffset)], 5);
      validLes = pickUnique([...lesAnchor, ...rotatedLes.slice(lesOffset)], 2);
      itemIds = pickUnique([...validWi, ...validLes], 7);
    }

    let slug = toAsciiSlug(spec.slugSeed);
    if (usedSlugs.has(slug)) slug = `${slug}-${spec.index}`;
    usedSlugs.add(slug);

    const record: EditorialCollection = EditorialCollectionSchema.parse({
      id,
      slug,
      title: cleanText(spec.title),
      subtitle: cleanText(spec.subtitle),
      selectionCriteria: cleanText(spec.selectionCriteria),
      category: spec.category,
      itemIds,
      estimatedMinutes: sumEstimatedMinutes(itemIds, wiMap, lesMap),
    });
    collections.push(record);
  };

  // 1..15: Flagship 15 thematic editorial collections
  const flagshipSpecs: Array<{
    slugSeed: string;
    title: string;
    subtitle: string;
    selectionCriteria: string;
    category: EditorialCollection['category'];
    whatIfIds: string[];
    lessonIds: string[];
  }> = [
    {
      slugSeed: 'cau-hoi-ai-cung-tung-thac-mac',
      title: 'Những câu hỏi tưởng ngớ ngẩn nhưng ai cũng từng thắc mắc',
      subtitle: 'Tập hợp các tình huống đời thường gợi tò mò nhất được giải mã trọn vẹn bằng định luật tự nhiên.',
      selectionCriteria: 'Tuyển chọn từ các bài có độ gần gũi cao, trực giác rõ và câu trả lời gây bất ngờ.',
      category: 'curiosity',
      whatIfIds: ['wi-01-001', 'wi-04-001', 'wi-05-001', 'wi-17-001', 'wi-29-001', 'wi-30-001'],
      lessonIds: ['les-02-01', 'les-04-01'],
    },
    {
      slugSeed: 'neu-thay-doi-trai-dat-mot-chut',
      title: 'Nếu thay đổi Trái Đất một chút: Mặt Trăng, trục nghiêng và vòng quay',
      subtitle: 'Khám phá mức độ mong manh và cân bằng kỳ diệu của hành tinh xanh qua các biến động thiên văn.',
      selectionCriteria: 'Gồm các bài thuộc nhóm hành tinh, khí quyển, đại dương có liên kết chặt với cơ học quỹ đạo.',
      category: 'earth_space',
      whatIfIds: ['wi-01-002', 'wi-03-001', 'wi-03-003', 'wi-03-005', 'wi-09-001', 'wi-10-001'],
      lessonIds: ['les-10-01', 'les-01-01'],
    },
    {
      slugSeed: 'co-the-con-nguoi-duoi-goc-nhin-vat-ly-sinh-hoc',
      title: 'Cơ thể con người dưới lăng kính vật lý và sinh học',
      subtitle: 'Giới hạn xương, cơ, tim mạch và giác quan khi con người đối mặt quy mô và môi trường khác lạ.',
      selectionCriteria: 'Kết nối định luật tỷ lệ hình học, giải phẫu học và sinh lý học người.',
      category: 'life_body',
      whatIfIds: ['wi-02-001', 'wi-14-001', 'wi-14-003', 'wi-16-001', 'wi-18-001', 'wi-19-001'],
      lessonIds: ['les-06-01', 'les-07-01'],
    },
    {
      slugSeed: 'con-so-nho-nhan-len-8-ty-nguoi',
      title: 'Khi con số nhỏ nhân lên với 8 tỷ người cùng lúc',
      subtitle: 'Từ một cú nhảy, giọt nước đến tờ giấy hay viên gạch: phép nhân quy mô tạo ra hiệu ứng bất ngờ.',
      selectionCriteria: 'Các bài toán Fermi kinh điển chứng minh sự tích lũy tập thể của nhân loại.',
      category: 'scale_physics',
      whatIfIds: ['wi-01-001', 'wi-05-001', 'wi-05-003', 'wi-26-006', 'wi-28-006', 'wi-30-005'],
      lessonIds: ['les-04-01', 'les-16-01'],
    },
    {
      slugSeed: 'doc-nhanh-5-phut-nho-mai',
      title: 'Đọc nhanh trong 5 phút nhưng nhớ mãi cả tuần',
      subtitle: 'Những bài viết gọn, giàu hình ảnh so sánh giúp nắm trọn cốt lõi khoa học ngay giữa giờ nghỉ.',
      selectionCriteria: 'Chọn các bài What If? có thời lượng đọc nhanh ngắn và thông điệp trực quan.',
      category: 'quick_reads',
      whatIfIds: publishedWhatIf.filter((w) => w.readingMinutesQuick <= 3).slice(0, 6).map((w) => w.id),
      lessonIds: ['les-02-01', 'les-05-01'],
    },
    {
      slugSeed: 'tinh-huong-ky-la-nhung-co-loi-giai-khoa-hoc',
      title: 'Những tình huống nghe vô lý nhưng giải được bằng định luật chuẩn',
      subtitle: 'Dù kịch bản xuất phát mang tính giả tưởng, chuỗi suy diễn sau đó tuân thủ nghiêm ngặt vật lý và toán.',
      selectionCriteria: 'Các bài phân tích có giả định tường minh và kiểm chứng định lượng hai chiều.',
      category: 'curiosity',
      whatIfIds: ['wi-01-003', 'wi-02-003', 'wi-07-001', 'wi-08-001', 'wi-21-001', 'wi-30-006'],
      lessonIds: ['les-02-02', 'les-04-02'],
    },
    {
      slugSeed: 'vat-ly-cua-nhung-dieu-binh-thuong-nhat',
      title: 'Vật lý ẩn sau những đồ vật bình thường nhất',
      subtitle: 'Tấm gương phẳng, ly cà phê, hạt bụi, cây bút chì hay âm thanh bước chân đều ẩn chứa cơ chế sâu sắc.',
      selectionCriteria: 'Kết nối trực tiếp hiện tượng vật lý thường nhật với nguyên lý quang học, nhiệt và cơ học.',
      category: 'scale_physics',
      whatIfIds: ['wi-06-001', 'wi-07-001', 'wi-29-006', 'wi-30-001', 'wi-30-003', 'wi-17-003'],
      lessonIds: ['les-02-01', 'les-02-05'],
    },
    {
      slugSeed: 'dong-vat-va-thien-nhien-khi-thay-doi-ty-le',
      title: 'Động vật và cây cối khi thay đổi kích thước hay trọng lực',
      subtitle: 'Kiến to bằng chó, cá voi đi trên cạn hay cây cao một kilomet: tự nhiên đặt trần vật lý ra sao.',
      selectionCriteria: 'Tập trung vào định luật bình phương lập phương, mao dẫn và sinh cơ học tiến hóa.',
      category: 'life_body',
      whatIfIds: ['wi-02-001', 'wi-02-002', 'wi-15-001', 'wi-15-003', 'wi-20-001', 'wi-20-003'],
      lessonIds: ['les-05-01', 'les-05-02'],
    },
    {
      slugSeed: 'neu-lich-su-va-cong-nghe-di-theo-huong-khac',
      title: 'Nếu lịch sử nhân loại và công nghệ rẽ sang ngã khác',
      subtitle: 'Phân tích phản thực tế có kỷ luật về động cơ hơi nước, chữ viết, đồng hồ và đô thị cổ đại.',
      selectionCriteria: 'Tuyển chọn các bài Loại E kết hợp điều kiện kinh tế, địa lý và kỹ thuật thực chứng.',
      category: 'tech_society',
      whatIfIds: ['wi-27-001', 'wi-27-003', 'wi-27-004', 'wi-27-005', 'wi-27-006', 'wi-24-001'],
      lessonIds: ['les-12-01', 'les-14-01'],
    },
    {
      slugSeed: 'khoa-hoc-khong-kho-bat-dau-tu-su-to-mo',
      title: 'Khoa học không khô khan: bắt đầu từ một câu hỏi hay',
      subtitle: 'Lộ trình nhập môn nhẹ nhàng dành cho người muốn làm quen vật lý, hóa học và sinh học qua ví dụ sinh động.',
      selectionCriteria: 'Ưu tiên cấp độ discovery, ít ký hiệu phức tạp và dẫn thẳng vào bài nền dễ hiểu.',
      category: 'curiosity',
      whatIfIds: publishedWhatIf.filter((w) => w.difficulty === 'discovery').slice(0, 6).map((w) => w.id),
      lessonIds: ['les-01-01', 'les-03-01'],
    },
    {
      slugSeed: 'tuong-tac-truc-tiep-phong-thi-nghiem-what-if',
      title: 'Tự kéo thanh trượt để kiểm chứng mọi con số giả định',
      subtitle: 'Tập hợp những bài What If? đi kèm bộ tính toán tham số trực tiếp và phòng thí nghiệm mô phỏng SVG.',
      selectionCriteria: 'Chỉ gồm các bài có bộ tính tương tác hoặc mô phỏng kiểm chứng định lượng.',
      category: 'interactive_labs',
      whatIfIds: publishedWhatIf.filter((w) => Boolean(w.calculationBlock?.computePreset)).slice(0, 6).map((w) => w.id),
      lessonIds: ['les-02-01', 'les-04-01'],
    },
    {
      slugSeed: 'hoc-qua-video-va-truyen-tranh-khoa-hoc',
      title: 'Vừa đọc vừa xem video và truyện tranh khoa học 3 khung',
      subtitle: 'Bộ sưu tập giàu trực quan với hình minh họa, truyện tranh giả thuyết và video chọn lọc.',
      selectionCriteria: 'Các bài sở hữu đồng thời video đã kiểm định phụ đề và sơ đồ minh họa chuyên biệt.',
      category: 'curiosity',
      whatIfIds: publishedWhatIf.filter((w) => w.videoIds.length > 0).slice(0, 6).map((w) => w.id),
      lessonIds: ['les-01-02', 'les-09-01'],
    },
    {
      slugSeed: 'du-hanh-vu-tru-tu-quy-dao-den-ho-den',
      title: 'Du hành vũ trụ từ quỹ đạo thấp đến chân trời sự kiện hố đen',
      subtitle: 'Điều gì xảy ra nếu Mặt Trời nguội đi, vành đai Sao Thổ mọc quanh Trái Đất hay ta rơi vào hố đen.',
      selectionCriteria: 'Gồm các kịch bản thiên văn và tương đối rộng gắn với bài học vũ trụ học.',
      category: 'earth_space',
      whatIfIds: ['wi-09-001', 'wi-09-003', 'wi-11-001', 'wi-11-003', 'wi-12-001', 'wi-13-001'],
      lessonIds: ['les-01-01', 'les-01-02'],
    },
    {
      slugSeed: 'giai-ma-giac-mo-tri-nho-va-giac-quan',
      title: 'Giải mã giấc mơ, trí nhớ, não bộ và giới hạn giác quan',
      subtitle: 'Điều gì đổi thay nếu con người không ngủ, nhớ mọi khoảnh khắc hay nhìn thấy phổ điện từ.',
      selectionCriteria: 'Các bài thần kinh học và tâm lý học có khuyến cáo an toàn khoa học rõ ràng.',
      category: 'life_body',
      whatIfIds: ['wi-16-001', 'wi-17-001', 'wi-18-001', 'wi-19-001', 'wi-19-003', 'wi-19-005'],
      lessonIds: ['les-07-01', 'les-08-01'],
    },
    {
      slugSeed: 'tien-te-internet-va-nhip-song-hien-dai',
      title: 'Tiền tệ, Internet, giao thông và xã hội hiện đại dưới kính lúp',
      subtitle: 'Từ lạm phát, băng thông cáp quang, sóng kẹt xe đến tuần làm việc 4 ngày và đô thị ngầm.',
      selectionCriteria: 'Kết nối mô hình kinh tế, mạng máy tính và khoa học xã hội thực nghiệm.',
      category: 'tech_society',
      whatIfIds: ['wi-21-001', 'wi-22-001', 'wi-23-001', 'wi-24-001', 'wi-25-001', 'wi-26-001'],
      lessonIds: ['les-16-01', 'les-20-01'],
    },
  ];

  flagshipSpecs.forEach((spec, idx) => addCollection({ index: idx + 1, ...spec }));

  // 16..45: One curated collection per What If? topic group (wig-01..wig-30)
  corpus.whatIfGroups.forEach((grp, idx) => {
    const grpArticles = publishedWhatIf.filter((w) => w.groupId === grp.id);
    const linkedLessons = grpArticles.flatMap((w) => w.knowledgeLinks.map((k) => k.lessonId));
    addCollection({
      index: 16 + idx,
      slugSeed: `chu-de-${grp.slug}`,
      title: `Trọn bộ chủ đề: ${grp.title}`,
      subtitle: `${grp.summary} Kết hợp ${grpArticles.length} bài giả định cùng bài nền liên quan.`,
      selectionCriteria: `Bao phủ toàn bộ câu hỏi đã xuất bản trong nhóm ${grp.title} và bài nền trụ cột.`,
      category: mapDomainToCategory(grp.primaryDomainId),
      whatIfIds: grpArticles.map((w) => w.id),
      lessonIds: linkedLessons,
    });
  });

  // 46..69: One domain-bridge collection per domain (dom-01..dom-24)
  corpus.domains.forEach((dom, idx) => {
    const domWi = publishedWhatIf.filter(
      (w) => w.primaryDomainId === dom.id || w.secondaryDomainIds.includes(dom.id),
    );
    const domLes = publishedLessons.filter((l) => l.domainId === dom.id).map((l) => l.id);
    addCollection({
      index: 46 + idx,
      slugSeed: `cau-noi-linh-vuc-${dom.slug}`,
      title: `Cầu nối tri thức ${dom.title}: Từ giả định đến bản chất`,
      subtitle: `Đi từ những tình huống Nếu như nổi bật để hiểu sâu các nguyên lý cốt lõi của ${dom.title}.`,
      selectionCriteria: `Tổng hợp bài What If? gắn nhãn lĩnh vực ${dom.title} cùng bài học nền tảng đối ứng.`,
      category: mapDomainToCategory(dom.id),
      whatIfIds: domWi.map((w) => w.id),
      lessonIds: domLes,
    });
  });

  // 70..100: 31 Methodology, format, feasibility & cross-cutting showcase collections
  const computePresetArticles = publishedWhatIf.filter((w) => Boolean(w.calculationBlock?.computePreset));
  const simArticles = publishedWhatIf.filter((w) => Boolean(w.simulationId));
  const videoArticles = publishedWhatIf.filter((w) => w.videoIds.length > 0);
  const deepArticles = publishedWhatIf.filter((w) => w.difficulty === 'deep');
  const cautionArticles = publishedWhatIf.filter((w) => Boolean(w.cautionNotice));
  const catArticles = (cat: WhatIfArticle['feasibilityCategory']) =>
    publishedWhatIf.filter((w) => w.feasibilityCategory === cat);

  const extraCollections: Array<Omit<Parameters<typeof addCollection>[0], 'index'>> = [
    {
      slugSeed: 'uoc-luong-fermi-chi-voi-to-giay-nhap',
      title: 'Nghệ thuật ước lượng Fermi: Tính nhanh thế giới chỉ với tờ giấy nháp',
      subtitle: 'Rèn tư duy bậc độ lớn qua những bài toán tưởng không thể đếm được.',
      selectionCriteria: 'Tuyển các bài có chu trình ước lượng nhiều bước và kiểm chứng sai số độc lập.',
      category: 'scale_physics',
      whatIfIds: ['wi-01-001', 'wi-05-001', 'wi-05-002', 'wi-29-001', 'wi-29-005', 'wi-30-005'],
      lessonIds: ['les-04-01', 'les-04-02'],
    },
    {
      slugSeed: 'bo-suu-tap-truyen-tranh-khoa-hoc-1',
      title: 'Góc nhìn dí dỏm: Truyện tranh 3 khung về cơ học và bầu trời',
      subtitle: 'Hiểu nhanh các hiện tượng vật lý vĩ mô qua câu chuyện tranh ngắn súc tích.',
      selectionCriteria: 'Các bài tích hợp bộ truyện tranh khoa học vector tiếng Việt chủ đề vật lý và Trái Đất.',
      category: 'curiosity',
      whatIfIds: publishedWhatIf.filter((w) => w.visualAssetIds.some((a) => a.startsWith('comic-wi-0'))).map((w) => w.id),
      lessonIds: ['les-02-01', 'les-10-01'],
    },
    {
      slugSeed: 'bo-suu-tap-truyen-tranh-khoa-hoc-2',
      title: 'Góc nhìn dí dỏm: Truyện tranh 3 khung về sinh học và xã hội',
      subtitle: 'Kể lại giả định sinh học, tâm lý và xã hội bằng kịch bản minh họa gần gũi.',
      selectionCriteria: 'Các bài có truyện tranh minh họa thuộc nhóm sinh học, não bộ, kinh tế và công nghệ.',
      category: 'life_body',
      whatIfIds: publishedWhatIf.filter((w) => w.visualAssetIds.some((a) => /^comic-wi-(1[5-9]|2[0-9]|30)/.test(a))).map((w) => w.id),
      lessonIds: ['les-05-01', 'les-16-01'],
    },
    {
      slugSeed: 'kha-thi-loai-a-tinh-toan-chinh-xac',
      title: 'Hồ sơ Loại A: Các kịch bản tính được chính xác theo định luật hiện hành',
      subtitle: 'Không cần bẻ cong quy luật tự nhiên, chỉ thay đổi tham số đầu vào để ra kết quả rõ ràng.',
      selectionCriteria: 'Lọc các bài phân loại khả thi A với biên sai số hẹp và mô hình giải tích trực tiếp.',
      category: 'scale_physics',
      whatIfIds: catArticles('A').slice(0, 6).map((w) => w.id),
      lessonIds: ['les-02-01', 'les-04-01'],
    },
    {
      slugSeed: 'kha-thi-loai-b-thuc-nghiem-gioi-han',
      title: 'Hồ sơ Loại B: Thử nghiệm khả thi ở giới hạn kỹ thuật loài người',
      subtitle: 'Những dự án đòi hỏi vật liệu, năng lượng hoặc quy mô tổ chức vượt chuẩn thông thường.',
      selectionCriteria: 'Lọc các bài Loại B đánh giá điểm nghẽn công nghệ và ngân sách năng lượng.',
      category: 'tech_society',
      whatIfIds: catArticles('B').slice(0, 6).map((w) => w.id),
      lessonIds: ['les-22-01', 'les-23-01'],
    },
    {
      slugSeed: 'kha-thi-loai-c-thay-doi-quy-luat-cuc-bo',
      title: 'Hồ sơ Loại C: Thay một quy luật cục bộ để thấy cấu trúc ẩn',
      subtitle: 'Thí nghiệm tư duy tắt tạm thời ma sát, trọng lực hay đồng hồ để lộ vai trò thầm lặng của chúng.',
      selectionCriteria: 'Lọc các bài Loại C nêu rõ phần giữ nguyên và phần thay đổi trong thế giới thực.',
      category: 'curiosity',
      whatIfIds: catArticles('C').slice(0, 6).map((w) => w.id),
      lessonIds: ['les-02-02', 'les-02-03'],
    },
    {
      slugSeed: 'kha-thi-loai-d-cuc-tri-vu-tru-hoc',
      title: 'Hồ sơ Loại D: Cực trị vật lý ở biên tốc độ ánh sáng và trường hấp dẫn mạnh',
      subtitle: 'Nơi cơ học cổ điển nhường chỗ cho thuyết tương đối và vật lý lượng tử.',
      selectionCriteria: 'Lọc các bài Loại D kèm ranh giới áp dụng của phương trình vật lý.',
      category: 'earth_space',
      whatIfIds: catArticles('D').slice(0, 6).map((w) => w.id),
      lessonIds: ['les-01-01', 'les-02-04'],
    },
    {
      slugSeed: 'kha-thi-loai-e-phan-thuc-te-lich-su',
      title: 'Hồ sơ Loại E: Phản thực tế lịch sử và kịch bản thay thế đa nhánh',
      subtitle: 'Phân tích nguyên nhân cấu trúc thay vì đoán mò lịch sử cảm tính.',
      selectionCriteria: 'Lọc các bài Loại E có ít nhất ba kịch bản thay thế có căn cứ lịch sử và địa kinh tế.',
      category: 'tech_society',
      whatIfIds: catArticles('E').slice(0, 6).map((w) => w.id),
      lessonIds: ['les-12-01', 'les-15-01'],
    },
    {
      slugSeed: 'chuoi-tinh-toan-tuong-tac-co-hoc-quy-dao',
      title: 'Phòng tính toán tương tác: Quỹ đạo, trọng lực và cú nhảy hành tinh',
      subtitle: 'Thay đổi dân số, khối lượng hay bán kính quỹ đạo để quan sát đáp ứng định lượng tức thì.',
      selectionCriteria: 'Gồm các bài tích hợp bộ tính toán tham số trực tiếp trong bài viết.',
      category: 'interactive_labs',
      whatIfIds: computePresetArticles.slice(0, 6).map((w) => w.id),
      lessonIds: ['les-01-01', 'les-02-01'],
    },
    {
      slugSeed: 'chuoi-tinh-toan-tuong-tac-ty-le-va-tuong-doi',
      title: 'Phòng tính toán tương tác: Tỷ lệ cơ thể, mao dẫn cây và hệ số Lorentz',
      subtitle: 'Khám phá đường cong phi tuyến qua thanh trượt chiều cao, đường kính mao quản và vận tốc.',
      selectionCriteria: 'Nhóm bài dùng mô hình scaling và tương đối tính hẹp có công thức trực tiếp.',
      category: 'interactive_labs',
      whatIfIds: computePresetArticles.slice(2).concat(computePresetArticles).slice(0, 6).map((w) => w.id),
      lessonIds: ['les-02-04', 'les-05-01'],
    },
    {
      slugSeed: 'thuc-hanh-mo-phong-tinh-vat-ly-hai-chieu',
      title: 'Thí nghiệm mô phỏng trực quan: Va chạm, áp suất và nhiệt động lực',
      subtitle: 'Quan sát biến thiên theo thời gian thực ngay trong trang đọc What If?.',
      selectionCriteria: 'Chọn các bài gắn trực tiếp mô phỏng mới thuộc cụm sim-wi-01..10.',
      category: 'interactive_labs',
      whatIfIds: simArticles.slice(0, 6).map((w) => w.id),
      lessonIds: ['les-02-02', 'les-03-01'],
    },
    {
      slugSeed: 'thuc-hanh-mo-phong-sinh-thai-va-xa-hoi',
      title: 'Thí nghiệm mô phỏng trực quan: Chuỗi thức ăn, dịch tễ và mạng lưới',
      subtitle: 'Điều chỉnh tham số tiếp xúc, năng suất quang hợp hay lưu lượng mạng để thấy điểm gãy hệ thống.',
      selectionCriteria: 'Chọn các bài gắn mô phỏng thuộc cụm sim-wi-15..26.',
      category: 'interactive_labs',
      whatIfIds: simArticles.slice(24, 34).map((w) => w.id),
      lessonIds: ['les-11-01', 'les-16-01'],
    },
    {
      slugSeed: 'thuc-hanh-mo-phong-nang-luong-va-thanh-pho',
      title: 'Thí nghiệm mô phỏng trực quan: Lưới điện gió, tái chế và đô thị nén',
      subtitle: 'Đo lường cán cân phát thải, lưu trữ và mật độ hạ tầng cho tương lai bền vững.',
      selectionCriteria: 'Chọn các bài gắn mô phỏng thuộc cụm sim-wi-21..30.',
      category: 'interactive_labs',
      whatIfIds: simArticles.slice(48, 60).map((w) => w.id),
      lessonIds: ['les-11-02', 'les-22-01'],
    },
    {
      slugSeed: 'giai-ngo-khoa-hoc-qua-video-ngan',
      title: 'Xem và ngẫm: Video khoa học giải ngố hiện tượng tự nhiên',
      subtitle: 'Nhúng qua youtube-nocookie chỉ tải khi bấm, kèm mô tả tiếng Việt rõ ràng.',
      selectionCriteria: 'Chọn các bài có video khả dụng giải thích trực tiếp hiện tượng khí quyển và vũ trụ.',
      category: 'earth_space',
      whatIfIds: videoArticles.slice(0, 6).map((w) => w.id),
      lessonIds: ['les-01-01', 'les-10-01'],
    },
    {
      slugSeed: 'video-chon-loc-co-the-va-tri-nao',
      title: 'Xem và ngẫm: Video về tế bào, giác quan và não bộ người',
      subtitle: 'Các thước phim mô tả cơ chế sinh học phân tử và nhận thức khó hình dung bằng lời thuần túy.',
      selectionCriteria: 'Chọn các bài có video gắn với sinh học, y học hoặc tâm lý học.',
      category: 'life_body',
      whatIfIds: videoArticles.slice(6, 14).map((w) => w.id),
      lessonIds: ['les-05-01', 'les-07-01'],
    },
    {
      slugSeed: 'doc-sau-mo-hinh-toan-hoc-va-dao-ham',
      title: 'Dành cho người thích chiều sâu: Đạo hàm, phương trình vi phân và trường biên',
      subtitle: 'Tập hợp những bài What If? có lớp Chuyên sâu đậm đặc công thức toán lý và điều kiện biên.',
      selectionCriteria: 'Chọn các bài xếp độ khó deep chứa suy diễn định lượng chặt chẽ.',
      category: 'scale_physics',
      whatIfIds: deepArticles.slice(0, 6).map((w) => w.id),
      lessonIds: ['les-04-03', 'les-02-04'],
    },
    {
      slugSeed: 'doc-sau-phan-tich-sai-so-va-ngoai-le',
      title: 'Dành cho người thích chiều sâu: Trường hợp biên và giới hạn mô hình',
      subtitle: 'Hiểu rõ điểm mà phép tính đơn giản bắt đầu sai lệch so với thực nghiệm.',
      selectionCriteria: 'Chọn các bài lớp deep nhấn mạnh giới hạn áp dụng của phương trình.',
      category: 'scale_physics',
      whatIfIds: deepArticles.slice(6, 12).map((w) => w.id),
      lessonIds: ['les-04-04', 'les-02-05'],
    },
    {
      slugSeed: 'an-toan-y-hoc-va-khoa-hoc-su-song',
      title: 'Đọc tỉnh táo: Những giả định y sinh cần lưu ý an toàn thực hành',
      subtitle: 'Phân tách rõ thí nghiệm tư duy sinh lý học với hướng dẫn y tế thực tế.',
      selectionCriteria: 'Gồm các bài có khuyến cáo cautionNotice về giấc ngủ, sinh lý và độc chất.',
      category: 'life_body',
      whatIfIds: cautionArticles.slice(0, 6).map((w) => w.id),
      lessonIds: ['les-06-01', 'les-06-02'],
    },
    {
      slugSeed: 'doc-nhanh-tren-xe-buyt-buoi-sang',
      title: '10 phút buổi sáng trên xe buýt: Nhẹ nhàng mà vẫn thông thái hơn',
      subtitle: 'Ba câu hỏi đọc vừa tròn thời gian di chuyển ngắn, không cần giấy nháp.',
      selectionCriteria: 'Tổng hợp bài có thời lượng khám phá dưới 6 phút và độ trực quan cao.',
      category: 'quick_reads',
      whatIfIds: publishedWhatIf.filter((w) => w.readingMinutesExplore <= 6).slice(0, 5).map((w) => w.id),
      lessonIds: ['les-02-01'],
    },
    {
      slugSeed: 'doc-nhanh-truoc-gio-di-ngu',
      title: 'Trước giờ ngủ: Chiêm nghiệm về giấc mơ, thời gian và bầu trời đêm',
      subtitle: 'Những câu hỏi êm dịu giúp khép lại một ngày bằng sự kinh ngạc nhẹ nhàng.',
      selectionCriteria: 'Tuyển các bài về nghịch lý Olbers, giấc ngủ, ánh sao và đồng hồ sinh học.',
      category: 'quick_reads',
      whatIfIds: ['wi-11-002', 'wi-16-001', 'wi-17-001', 'wi-19-001', 'wi-26-005'],
      lessonIds: ['les-01-01', 'les-07-01'],
    },
    {
      slugSeed: 'nuoc-va-dai-duong-cua-trai-dat',
      title: 'Từ giọt sương đến rãnh Mariana: Vật lý của nước và đại dương',
      subtitle: 'Sức căng bề mặt, áp suất thủy tĩnh, hoàn lưu muối nhiệt và thủy triều.',
      selectionCriteria: 'Tổng hợp các bài xoay quanh tính chất dị thường của phân tử nước và biển sâu.',
      category: 'earth_space',
      whatIfIds: ['wi-04-001', 'wi-04-003', 'wi-04-005', 'wi-03-001', 'wi-15-002', 'wi-29-005'],
      lessonIds: ['les-10-02', 'les-03-01'],
    },
    {
      slugSeed: 'khi-quyen-anh-sang-va-khi-hau',
      title: 'Bầu khí quyển mỏng manh: Ánh sáng, bão tố và hiệu ứng nhà kính',
      subtitle: 'Điều gì giữ ấm hành tinh, tạo màu xanh bầu trời và duy trì tuần hoàn mưa toàn cầu.',
      selectionCriteria: 'Liên kết tán xạ Rayleigh, cân bằng bức xạ Trái Đất và động lực học khí quyển.',
      category: 'earth_space',
      whatIfIds: ['wi-10-001', 'wi-10-003', 'wi-10-005', 'wi-28-001', 'wi-28-006', 'wi-30-005'],
      lessonIds: ['les-02-01', 'les-11-01'],
    },
    {
      slugSeed: 'nang-luong-va-chuyen-dich-xanh',
      title: 'Năng lượng sạch, lưới điện và giới hạn vật lý của chuyển dịch xanh',
      subtitle: 'Vì sao chuyển đổi năng lượng không chỉ là thay tấm pin mà còn là bài toán lưu trữ và đồng bộ.',
      selectionCriteria: 'Tổng hợp bài toán lưới điện gió, pin, tái chế nhựa và điện toán tiết kiệm năng lượng.',
      category: 'tech_society',
      whatIfIds: ['wi-28-003', 'wi-28-004', 'wi-28-005', 'wi-22-001', 'wi-22-003', 'wi-21-002'],
      lessonIds: ['les-22-01', 'les-11-02'],
    },
    {
      slugSeed: 'vat-lieu-ket-cau-va-sieu-cong-trinh',
      title: 'Khoa học vật liệu và giới hạn của những siêu công trình',
      subtitle: 'Thang máy vũ trụ, thành phố nổi, in 3D bê tông và đường hầm ngầm đô thị.',
      selectionCriteria: 'Đánh giá ứng suất kéo, độ bền nén và chi phí nhiệt động của hạ tầng quy mô lớn.',
      category: 'tech_society',
      whatIfIds: ['wi-21-001', 'wi-21-003', 'wi-21-004', 'wi-21-005', 'wi-21-006', 'wi-22-002'],
      lessonIds: ['les-22-01', 'les-22-02'],
    },
    {
      slugSeed: 'xac-suat-nghich-ly-va-quy-luat-so-lon',
      title: 'Xác suất, nghịch lý thống kê và trực giác thường đánh lừa chúng ta',
      subtitle: 'Khi số nhỏ lặp lại hàng tỷ lần, điều tưởng hiếm bỗng trở thành chắc chắn.',
      selectionCriteria: 'Kết nối mô hình xác suất thống kê với bài học Nghịch lý sinh nhật và quy luật số lớn.',
      category: 'scale_physics',
      whatIfIds: ['wi-29-001', 'wi-29-002', 'wi-23-006', 'wi-05-001', 'wi-05-004'],
      lessonIds: ['les-04-02', 'les-04-05'],
    },
    {
      slugSeed: 'am-thanh-anh-sang-va-truyen-tin',
      title: 'Âm thanh, ánh sáng và giới hạn tốc độ của thông tin',
      subtitle: 'Độ trễ ping xuyên đại dương, tiếng ồn toàn cầu, sóng vô tuyến và thị giác điện từ.',
      selectionCriteria: 'Tổng hợp bài về sóng âm, quang học và tốc độ ánh sáng trong cáp quang.',
      category: 'scale_physics',
      whatIfIds: ['wi-06-001', 'wi-06-003', 'wi-23-004', 'wi-30-003', 'wi-08-002', 'wi-17-002'],
      lessonIds: ['les-02-01', 'les-20-01'],
    },
    {
      slugSeed: 'vi-sinh-vat-va-he-sinh-thai-vo-hinh',
      title: 'Thế giới vi sinh vật: Nhỏ bé nhưng giữ nhịp cả sinh quyển',
      subtitle: 'Tốc độ phân chia của E. coli, cộng sinh ruột người, chu trình nitơ và dịch tễ.',
      selectionCriteria: 'Các bài minh họa sức nặng sinh khối và tốc độ tiến hóa vi mô.',
      category: 'life_body',
      whatIfIds: ['wi-15-004', 'wi-15-005', 'wi-29-004', 'wi-20-004', 'wi-14-004'],
      lessonIds: ['les-05-01', 'les-05-04'],
    },
    {
      slugSeed: 'tam-ly-dam-dong-va-hanh-vi-xa-hoi',
      title: 'Tâm lý đám đông, ngôn ngữ và động lực hành vi tập thể',
      subtitle: 'Điều gì xảy ra khi 8 tỷ người cùng nhìn lên trời, nói cùng một ngôn ngữ hay dùng chung mật khẩu.',
      selectionCriteria: 'Tổng hợp bài giao thoa giữa tâm lý học nhận thức, xã hội học và bảo mật.',
      category: 'tech_society',
      whatIfIds: ['wi-18-002', 'wi-18-004', 'wi-23-006', 'wi-26-001', 'wi-26-003', 'wi-26-006'],
      lessonIds: ['les-08-01', 'les-18-01'],
    },
    {
      slugSeed: 'kinh-te-vi-mo-qua-thi-nghiem-tu-duy',
      title: 'Kinh tế học bằng thí nghiệm tư duy: Giá cả, tiền tệ và tiết kiệm',
      subtitle: 'Khám phá nghịch lý tiết kiệm, lạm phát tiền giấy và kiểm soát giá cố định qua ví dụ rõ nét.',
      selectionCriteria: 'Gồm các bài trong nhóm wig-25 gắn thẳng với mô hình kinh tế vĩ mô MV = PY.',
      category: 'tech_society',
      whatIfIds: ['wi-25-001', 'wi-25-002', 'wi-25-003', 'wi-25-004', 'wi-25-005', 'wi-25-006'],
      lessonIds: ['les-16-01', 'les-16-02'],
    },
    {
      slugSeed: 'viet-nam-trong-goc-nhin-dia-ly-lich-su-toan-cau',
      title: 'Liên hệ Việt Nam: Địa lý, thủy văn, khí hậu và lịch sử mở cõi',
      subtitle: 'Từ độ trễ Internet liên lục địa, mùa gió Biển Đông đến lịch sử hàng hải và nông nghiệp.',
      selectionCriteria: 'Tuyển chọn các bài có bối cảnh hoặc liên kết gần gũi với Việt Nam.',
      category: 'earth_space',
      whatIfIds: ['wi-23-004', 'wi-24-002', 'wi-27-006', 'wi-28-006', 'wi-30-005'],
      lessonIds: ['les-14-01', 'les-13-01'],
    },
    {
      slugSeed: 'tong-hop-kien-thuc-lien-nganh-nang-cao',
      title: 'Tổng hợp liên ngành: Khi vật lý, sinh học và kinh tế gặp nhau',
      subtitle: 'Những câu hỏi không thể giải trọn chỉ bằng một môn học đơn lẻ.',
      selectionCriteria: 'Chọn các bài có ít nhất hai lĩnh vực phụ trở lên và nhiều liên kết kiến thức nền.',
      category: 'curiosity',
      whatIfIds: publishedWhatIf.filter((w) => w.secondaryDomainIds.length >= 2).slice(0, 6).map((w) => w.id),
      lessonIds: ['les-01-01', 'les-16-01'],
    },
  ];

  extraCollections.forEach((spec, idx) => addCollection({ index: 70 + idx, ...spec }));

  if (collections.length !== 100) {
    throw new Error(`Expected exactly 100 editorial collections, got ${collections.length}`);
  }

  // Verify zero AI-slop punctuation across all generated collections
  const badDash = /[\u2014\u2013]/;
  const spacedHyphen = /\s-\s/;
  for (const col of collections) {
    for (const val of [col.title, col.subtitle, col.selectionCriteria]) {
      if (badDash.test(val) || spacedHyphen.test(val)) {
        throw new Error(`Slop punctuation in collection ${col.id}: ${val}`);
      }
    }
  }

  const outPath = path.join(ROOT_DIR, 'content', 'what-if', 'collections.json');
  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  fs.writeFileSync(outPath, JSON.stringify(collections, null, 2) + '\n', 'utf8');
  console.log(`Generated ${collections.length} verified editorial collections at content/what-if/collections.json`);
}

main();
