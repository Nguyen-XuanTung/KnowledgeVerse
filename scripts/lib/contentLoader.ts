import fs from 'node:fs';
import path from 'node:path';
import type {
  AssetRecord,
  BigQuestion,
  Branch,
  ClaimRecord,
  ConceptEdge,
  ConceptNode,
  Domain,
  EditorialCollection,
  LearningPath,
  Lesson,
  LicenseRecord,
  MythFact,
  QuizQuestion,
  SourceRecord,
  ThematicMap,
  Timeline,
  VideoRecord,
  WhatIfArticle,
  WhatIfCandidate,
  WhatIfGroup,
} from '../../src/domain/schemas/index.ts';

export const ROOT_DIR = process.cwd();
export const CONTENT_DIR = path.join(ROOT_DIR, 'content');

export function readJsonSafe<T>(filePath: string, fallback: T): T {
  if (!fs.existsSync(filePath)) return fallback;
  const raw = fs.readFileSync(filePath, 'utf8');
  return JSON.parse(raw) as T;
}

export function listJsonFiles(dirPath: string): string[] {
  if (!fs.existsSync(dirPath)) return [];
  const entries = fs.readdirSync(dirPath, { withFileTypes: true });
  const files: string[] = [];
  for (const entry of entries) {
    const full = path.join(dirPath, entry.name);
    if (entry.isDirectory()) {
      files.push(...listJsonFiles(full));
    } else if (entry.isFile() && entry.name.endsWith('.json')) {
      files.push(full);
    }
  }
  return files.sort();
}

export interface LoadedCorpus {
  domains: Domain[];
  branches: Branch[];
  paths: LearningPath[];
  concepts: ConceptNode[];
  edges: ConceptEdge[];
  sources: SourceRecord[];
  claims: ClaimRecord[];
  licenses: LicenseRecord[];
  assets: AssetRecord[];
  videos: VideoRecord[];
  lessons: Lesson[];
  quizzes: QuizQuestion[];
  myths: MythFact[];
  bigQuestions: BigQuestion[];
  timelines: Timeline[];
  maps: ThematicMap[];
  whatIfGroups: WhatIfGroup[];
  whatIfArticles: WhatIfArticle[];
  whatIfQuizzes: QuizQuestion[];
  whatIfCandidates: WhatIfCandidate[];
  editorialCollections: EditorialCollection[];
}

export function loadCorpus(): LoadedCorpus {
  const taxDir = path.join(CONTENT_DIR, 'taxonomy');
  const regDir = path.join(CONTENT_DIR, 'registries');

  const domains = readJsonSafe<Domain[]>(path.join(taxDir, 'domains.json'), []);
  const branches = readJsonSafe<Branch[]>(path.join(taxDir, 'branches.json'), []);
  const paths = readJsonSafe<LearningPath[]>(path.join(taxDir, 'paths.json'), []);
  const graph = readJsonSafe<{ concepts: ConceptNode[]; edges: ConceptEdge[] }>(
    path.join(taxDir, 'graph.json'),
    { concepts: [], edges: [] },
  );

  const loadShardedRegistry = <T>(baseFile: string, subDir: string): T[] => {
    const items: T[] = [...readJsonSafe<T[]>(path.join(regDir, baseFile), [])];
    for (const file of listJsonFiles(path.join(regDir, subDir))) {
      const data = readJsonSafe<T[]>(file, []);
      if (Array.isArray(data)) items.push(...data);
    }
    return items;
  };

  const sources = loadShardedRegistry<SourceRecord>('sources.json', 'sources');
  const claims = loadShardedRegistry<ClaimRecord>('claims.json', 'claims');
  const licenses = readJsonSafe<LicenseRecord[]>(path.join(regDir, 'licenses.json'), []);
  const assets = loadShardedRegistry<AssetRecord>('assets.json', 'assets');
  const videos = loadShardedRegistry<VideoRecord>('videos.json', 'videos');

  const lessons: Lesson[] = [];
  const quizzes: QuizQuestion[] = [];
  for (const file of listJsonFiles(path.join(CONTENT_DIR, 'domains'))) {
    const base = path.basename(file);
    if (base.startsWith('quizzes') || file.includes(`${path.sep}quizzes${path.sep}`)) {
      const data = readJsonSafe<QuizQuestion[]>(file, []);
      if (Array.isArray(data)) quizzes.push(...data);
    } else {
      const data = readJsonSafe<Lesson | Lesson[]>(file, []);
      if (Array.isArray(data)) lessons.push(...data);
      else if (data && typeof data === 'object') lessons.push(data);
    }
  }

  const myths: MythFact[] = [];
  for (const file of listJsonFiles(path.join(CONTENT_DIR, 'myths'))) {
    const data = readJsonSafe<MythFact[]>(file, []);
    if (Array.isArray(data)) myths.push(...data);
  }

  const bigQuestions: BigQuestion[] = [];
  for (const file of listJsonFiles(path.join(CONTENT_DIR, 'big-questions'))) {
    const data = readJsonSafe<BigQuestion[]>(file, []);
    if (Array.isArray(data)) bigQuestions.push(...data);
  }

  const timelines: Timeline[] = [];
  for (const file of listJsonFiles(path.join(CONTENT_DIR, 'timelines'))) {
    const data = readJsonSafe<Timeline | Timeline[]>(file, []);
    if (Array.isArray(data)) timelines.push(...data);
    else if (data && typeof data === 'object') timelines.push(data);
  }

  const maps: ThematicMap[] = [];
  for (const file of listJsonFiles(path.join(CONTENT_DIR, 'maps'))) {
    if (file.endsWith('.geojson.json') || file.includes(`${path.sep}geo${path.sep}`)) continue;
    const data = readJsonSafe<ThematicMap | ThematicMap[]>(file, []);
    if (Array.isArray(data)) maps.push(...data);
    else if (data && typeof data === 'object') maps.push(data);
  }

  const whatIfDir = path.join(CONTENT_DIR, 'what-if');
  const whatIfGroups = readJsonSafe<WhatIfGroup[]>(path.join(whatIfDir, 'groups.json'), []);
  const editorialCollections = readJsonSafe<EditorialCollection[]>(path.join(whatIfDir, 'collections.json'), []);

  const whatIfArticles: WhatIfArticle[] = [];
  for (const file of listJsonFiles(path.join(whatIfDir, 'articles'))) {
    const data = readJsonSafe<WhatIfArticle | WhatIfArticle[]>(file, []);
    if (Array.isArray(data)) whatIfArticles.push(...data);
    else if (data && typeof data === 'object') whatIfArticles.push(data);
  }

  const whatIfQuizzes: QuizQuestion[] = [];
  for (const file of listJsonFiles(path.join(whatIfDir, 'quizzes'))) {
    const data = readJsonSafe<QuizQuestion[]>(file, []);
    if (Array.isArray(data)) whatIfQuizzes.push(...data);
  }

  const whatIfCandidates: WhatIfCandidate[] = [];
  for (const file of listJsonFiles(path.join(whatIfDir, 'candidates'))) {
    const data = readJsonSafe<WhatIfCandidate[]>(file, []);
    if (Array.isArray(data)) whatIfCandidates.push(...data);
  }

  return {
    domains,
    branches,
    paths,
    concepts: graph.concepts,
    edges: graph.edges,
    sources,
    claims,
    licenses,
    assets,
    videos,
    lessons,
    quizzes,
    myths,
    bigQuestions,
    timelines,
    maps,
    whatIfGroups,
    whatIfArticles,
    whatIfQuizzes,
    whatIfCandidates,
    editorialCollections,
  };
}
