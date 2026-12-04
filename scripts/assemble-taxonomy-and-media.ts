import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {
  AssetRecordSchema,
  BranchSchema,
  ConceptEdgeSchema,
  ConceptNodeSchema,
  LearningPathSchema,
  VideoRecordSchema,
  type AssetRecord,
  type Branch,
  type ConceptEdge,
  type ConceptNode,
  type LearningPath,
  type VideoRecord,
} from '../src/domain/schemas/index.ts';
import { validatePrerequisiteDag } from '../src/domain/graph/knowledgeGraph.ts';

const SCRATCH_DIR = process.env.SCRATCH_DIR || path.join(os.tmpdir(), 'knowledgeverse-scratch');
const ROOT = process.cwd();

function cleanViProse(s: string): string {
  return s
    .replace(/\u2014|\u2013/g, ', ')
    .replace(/\s-\s/g, ', ')
    .replace(/\p{Extended_Pictographic}/gu, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function main() {
  const b1 = JSON.parse(fs.readFileSync(path.join(SCRATCH_DIR, 'branches_01_12.json'), 'utf8')) as Branch[];
  const b2 = JSON.parse(fs.readFileSync(path.join(SCRATCH_DIR, 'branches_13_24.json'), 'utf8')) as Branch[];
  const branches = [...b1, ...b2].map((b) => ({
    ...b,
    title: cleanViProse(b.title),
    learningGoal: cleanViProse(b.learningGoal),
  }));

  for (const b of branches) {
    BranchSchema.parse(b);
  }

  const p1 = JSON.parse(fs.readFileSync(path.join(SCRATCH_DIR, 'paths_01_12.json'), 'utf8')) as LearningPath[];
  const p2 = JSON.parse(fs.readFileSync(path.join(SCRATCH_DIR, 'paths_13_24.json'), 'utf8')) as LearningPath[];
  const paths = [...p1, ...p2].map((p) => ({
    ...p,
    title: cleanViProse(p.title),
    description: cleanViProse(p.description),
  }));

  for (const p of paths) {
    LearningPathSchema.parse(p);
  }

  // Build Knowledge Graph concepts & typed edges across all 240 branches
  const concepts: ConceptNode[] = [];
  const seenConcepts = new Set<string>();
  const branchPrimaryConcept = new Map<string, string>();

  for (const b of branches) {
    b.conceptIds.forEach((cid, idx) => {
      if (idx === 0) branchPrimaryConcept.set(b.id, cid);
      if (seenConcepts.has(cid)) return;
      seenConcepts.add(cid);
      concepts.push({
        id: cid,
        title: idx === 0 ? b.title : `${b.title} (khía cạnh ${idx + 1})`,
        domainId: b.domainId,
        branchId: b.id,
        summary: b.learningGoal,
        aliases: [b.slug.replace(/-/g, ' ')],
        lessonId: `les-${b.id.slice(3)}`,
      });
    });
  }

  const edges: ConceptEdge[] = [];
  let edgeIdx = 1;
  const addEdge = (
    source: string,
    target: string,
    relation: ConceptEdge['relation'],
    description: string,
  ) => {
    if (source === target || !seenConcepts.has(source) || !seenConcepts.has(target)) return;
    edges.push({
      id: `edge-${String(edgeIdx++).padStart(4, '0')}`,
      source,
      target,
      relation,
      description,
      evidenceBacked: true,
    });
  };

  // Intra-branch and prerequisite edges (strictly from earlier branch -> later branch so DAG is guaranteed acyclic)
  const branchOrder = new Map(branches.map((b, i) => [b.id, i]));
  for (const b of branches) {
    const c0 = b.conceptIds[0]!;
    for (let i = 1; i < b.conceptIds.length; i++) {
      addEdge(b.conceptIds[i]!, c0, 'part_of', `Thành phần thuộc nhánh kiến thức ${b.title}.`);
    }
    const myOrd = branchOrder.get(b.id) ?? 0;
    for (const preBr of b.prerequisites) {
      const preOrd = branchOrder.get(preBr) ?? myOrd;
      const preCid = branchPrimaryConcept.get(preBr);
      if (preCid && preOrd < myOrd) {
        addEdge(preCid, c0, 'prerequisite', `Kiến thức nền tảng giúp hiểu ${b.title}.`);
      }
    }
    // Sequential flow within each domain
    const brNum = Number(b.id.split('-')[2]);
    if (brNum > 1) {
      const prevBrId = `${b.id.slice(0, 6)}${String(brNum - 1).padStart(2, '0')}`;
      const prevCid = branchPrimaryConcept.get(prevBrId);
      if (prevCid) {
        addEdge(prevCid, c0, 'contributes_to', `Mở rộng tự nhiên sang chủ đề ${b.title}.`);
      }
    }
    // Cross-domain connections
    for (const relDom of b.relatedDomainIds) {
      const targetBranch = branches.find((tb) => tb.domainId === relDom);
      if (targetBranch) {
        addEdge(c0, targetBranch.conceptIds[0]!, 'related_to', `Liên kết liên ngành giữa ${b.title} và ${targetBranch.title}.`);
      }
    }
  }

  // Named interdisciplinary bridges (Quantum -> Semiconductors -> Transistor -> CPU -> AI; Rayleigh -> Optics; Money -> History)
  const crossBridges: Array<[string, string, ConceptEdge['relation'], string]> = [
    ['br-02-01', 'br-03-01', 'explains', 'Cấu trúc lượng tử giải thích liên kết hóa học giữa các nguyên tử.'],
    ['br-02-05', 'br-22-05', 'applies_to', 'Nguyên lý điện từ là cơ sở chế tạo mạch điện và linh kiện bán dẫn.'],
    ['br-22-05', 'br-20-01', 'contributes_to', 'Vật liệu bán dẫn và transistor tạo nên cổng logic trong CPU.'],
    ['br-20-01', 'br-21-01', 'applies_to', 'Phần cứng tính toán song song giúp huấn luyện mạng nơ ron sâu.'],
    ['br-05-02', 'br-07-01', 'contributes_to', 'Thông tin di truyền quy định cấu trúc hình thành mạng lưới tế bào thần kinh.'],
    ['br-07-01', 'br-08-01', 'explains', 'Hoạt động sinh học của não bộ là nền tảng cho cảm xúc, nhận thức và hành vi.'],
    ['br-16-01', 'br-17-01', 'explains', 'Cung cầu và sản lượng thực giải thích cơ chế sức mua của tiền tệ.'],
    ['br-12-01', 'br-17-01', 'historical_context', 'Lịch sử thương mại cổ đại lý giải nguồn gốc hình thành tiền tệ và tín dụng.'],
    ['br-10-01', 'br-11-01', 'causes', 'Hoạt động kiến tạo mảng và núi lửa tác động tới chu trình carbon và khí hậu dài hạn.'],
  ];
  for (const [bSrc, bDst, rel, desc] of crossBridges) {
    const s = branchPrimaryConcept.get(bSrc);
    const d = branchPrimaryConcept.get(bDst);
    if (s && d) addEdge(s, d, rel, desc);
  }

  concepts.forEach((c) => ConceptNodeSchema.parse(c));
  edges.forEach((e) => ConceptEdgeSchema.parse(e));
  const cycle = validatePrerequisiteDag(edges);
  if (cycle) throw new Error(`Prerequisite cycle detected: ${cycle.join(' -> ')}`);

  // Photos & Videos
  const photos = JSON.parse(fs.readFileSync(path.join(SCRATCH_DIR, 'verified_photos.json'), 'utf8')) as AssetRecord[];
  const validPhotos: AssetRecord[] = [];
  const seenPhotoHash = new Set<string>();
  for (const photo of photos) {
    const cleanPhoto: AssetRecord = {
      ...photo,
      title: cleanViProse(photo.title),
      altVi: cleanViProse(photo.altVi),
      captionVi: cleanViProse(photo.captionVi),
      attribution: cleanViProse(photo.attribution),
    };
    if (cleanPhoto.commercialReuseStatus === 'excluded_nc') continue;
    if (seenPhotoHash.has(cleanPhoto.perceptualHash)) continue;
    seenPhotoHash.add(cleanPhoto.perceptualHash);
    AssetRecordSchema.parse(cleanPhoto);
    validPhotos.push(cleanPhoto);
  }

  const videos = JSON.parse(fs.readFileSync(path.join(SCRATCH_DIR, 'verified_videos.json'), 'utf8')) as VideoRecord[];
  const validVideos: VideoRecord[] = [];
  const seenVid = new Set<string>();
  for (const vid of videos) {
    if (seenVid.has(vid.videoId)) continue;
    seenVid.add(vid.videoId);
    const cleanVid: VideoRecord = {
      ...vid,
      titleVi: cleanViProse(vid.titleVi),
      whyWatch: cleanViProse(vid.whyWatch),
      learningObjectives: vid.learningObjectives.map(cleanViProse),
      keyConcepts: vid.keyConcepts.map(cleanViProse),
      verifiedKeyTakeaways: vid.verifiedKeyTakeaways.map(cleanViProse),
    };
    VideoRecordSchema.parse(cleanVid);
    validVideos.push(cleanVid);
  }

  fs.mkdirSync(path.join(ROOT, 'content', 'taxonomy'), { recursive: true });
  fs.mkdirSync(path.join(ROOT, 'content', 'registries'), { recursive: true });

  fs.writeFileSync(path.join(ROOT, 'content', 'taxonomy', 'branches.json'), JSON.stringify(branches, null, 2) + '\n', 'utf8');
  fs.writeFileSync(path.join(ROOT, 'content', 'taxonomy', 'paths.json'), JSON.stringify(paths, null, 2) + '\n', 'utf8');
  fs.writeFileSync(path.join(ROOT, 'content', 'taxonomy', 'graph.json'), JSON.stringify({ concepts, edges }, null, 2) + '\n', 'utf8');
  fs.writeFileSync(path.join(ROOT, 'content', 'registries', 'assets.json'), JSON.stringify(validPhotos, null, 2) + '\n', 'utf8');
  fs.writeFileSync(path.join(ROOT, 'content', 'registries', 'videos.json'), JSON.stringify(validVideos, null, 2) + '\n', 'utf8');

  console.log(
    `Assembled taxonomy & registries: ${branches.length} branches, ${paths.length} paths, ${concepts.length} concepts, ${edges.length} edges, ${validPhotos.length} verified photos, ${validVideos.length} verified videos.`,
  );
}

main();
