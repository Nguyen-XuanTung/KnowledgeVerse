import type {
  AssetRecord,
  BigQuestion,
  Branch,
  ClaimRecord,
  ConceptEdge,
  ConceptNode,
  Domain,
  LearningPath,
  Lesson,
  LicenseRecord,
  MythFact,
  QuizQuestion,
  SourceRecord,
  ThematicMap,
  Timeline,
  VideoRecord,
} from '../domain/schemas/index.ts';
import type { LessonSummary } from '../domain/recommendation/discoveryEngine.ts';
import type { SearchDocument } from '../domain/search/searchEngine.ts';

export interface TaxonomyBundle {
  version: string;
  domains: Domain[];
  branches: Branch[];
  paths: LearningPath[];
}

export interface RegistriesBundle {
  sources: SourceRecord[];
  claims: ClaimRecord[];
  licenses: LicenseRecord[];
  assets: AssetRecord[];
  videos: VideoRecord[];
}

export interface DomainShard {
  domain: Domain;
  lessons: Lesson[];
  quizzes: QuizQuestion[];
  claims?: ClaimRecord[];
}

const cache = new Map<string, Promise<unknown>>();

function fetchJsonCached<T>(url: string): Promise<T> {
  const existing = cache.get(url);
  if (existing) return existing as Promise<T>;
  const promise = fetch(url).then((resp) => {
    if (!resp.ok) {
      cache.delete(url);
      throw new Error(`Không tải được dữ liệu ${url} (${resp.status})`);
    }
    return resp.json() as Promise<T>;
  });
  cache.set(url, promise);
  return promise;
}

export const contentClient = {
  getTaxonomy: () => fetchJsonCached<TaxonomyBundle>('/content/taxonomy.json'),
  getRegistries: () => fetchJsonCached<RegistriesBundle>('/content/registries.json'),
  getLessonIndex: () => fetchJsonCached<LessonSummary[]>('/content/lessons-index.json'),
  getDomainShard: (domainId: string) => fetchJsonCached<DomainShard>(`/content/domains/${domainId}.json`),
  getGraph: () => fetchJsonCached<{ concepts: ConceptNode[]; edges: ConceptEdge[] }>('/content/graph.json'),
  getMyths: () => fetchJsonCached<MythFact[]>('/content/myths.json'),
  getBigQuestions: () => fetchJsonCached<BigQuestion[]>('/content/big-questions.json'),
  getTimelines: () => fetchJsonCached<Timeline[]>('/content/timelines.json'),
  getMaps: () => fetchJsonCached<ThematicMap[]>('/content/maps.json'),
  getGeoJson: (file: string) => fetchJsonCached<unknown>(`/content/geo/${file}`),
  getSearchDocs: () => fetchJsonCached<SearchDocument[]>('/content/search-index.json'),

  async getLessonById(lessonId: string): Promise<{ lesson: Lesson; quizzes: QuizQuestion[]; claims: ClaimRecord[] } | null> {
    const idx = await this.getLessonIndex();
    const summary = idx.find((l) => l.id === lessonId);
    if (!summary) return null;
    const shard = await this.getDomainShard(summary.domainId);
    const lesson = shard.lessons.find((l) => l.id === lessonId);
    if (!lesson) return null;
    const quizzes = shard.quizzes.filter((q) => q.lessonId === lessonId);
    const claims = (shard.claims ?? []).filter((c) => c.lessonId === lessonId);
    return { lesson, quizzes, claims };
  },
};
