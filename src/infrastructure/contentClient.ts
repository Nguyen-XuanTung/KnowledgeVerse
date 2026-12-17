import type {
  AnthologyV2,
  AssetRecord,
  BigQuestion,
  Branch,
  CategoryV2,
  ClaimRecord,
  ConceptEdge,
  ConceptNode,
  Domain,
  EditorialCollection,
  FeasibilityCategory,
  LearningPath,
  Lesson,
  LicenseRecord,
  MythFact,
  QuizQuestion,
  SourceRecord,
  StoryFormat,
  StoryV2,
  ThematicMap,
  Timeline,
  VideoRecord,
  WhatIfArticle,
  WhatIfGroup,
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

export interface LightweightAssetThumb {
  localPath: string;
  altVi: string;
  width: number;
  height: number;
  attribution?: string;
  sourceUrl?: string;
  license?: string;
  licenseUrl?: string;
}

export interface StoryV2Summary {
  id: string;
  slug: string;
  title: string;
  dek: string;
  categoryId: string;
  topics: string[];
  searchTags: string[];
  format: StoryFormat;
  edition?: '2.0' | '3.0';
  storytellingMode?: string;
  readingMinutes: number;
  wordCount: number;
  heroAssetId?: string;
  heroAsset?: LightweightAssetThumb;
  figureCount?: number;
  videoCount?: number;
  anthologyIds: string[];
  hasSimulation: boolean;
  totalScore: number;
  updatedAt: string;
  legacyOriginId?: string;
}

export type AnthologyV2WithCover = AnthologyV2 & { heroAsset?: LightweightAssetThumb };

export interface V2IndexBundle {
  version: string;
  categories: CategoryV2[];
  stories: StoryV2Summary[];
  anthologies: AnthologyV2WithCover[];
}

export interface V2CategoryShard {
  category: CategoryV2;
  stories: StoryV2[];
}

export interface WhatIfSummary {
  id: string;
  slug: string;
  question: string;
  groupId: string;
  primaryDomainId: string;
  secondaryDomainIds: string[];
  feasibilityCategory: FeasibilityCategory;
  difficulty: 'discovery' | 'mechanism' | 'deep';
  readingMinutesQuick: number;
  readingMinutesExplore: number;
  readingMinutesDeep: number;
  heroAssetId: string;
  visualCount: number;
  videoCount: number;
  simulationId?: string;
  hasCalculation: boolean;
  hasInteractiveCalc: boolean;
  shortAnswer: string;
  hypothesisSummary: string;
  tags: string[];
  aliases: string[];
  revision: string;
  lastReviewedDate: string;
}

export interface WhatIfIndexBundle {
  groups: WhatIfGroup[];
  articles: WhatIfSummary[];
  collections: EditorialCollection[];
}

export interface WhatIfGroupShard {
  group: WhatIfGroup;
  articles: WhatIfArticle[];
  quizzes: QuizQuestion[];
  claims: ClaimRecord[];
}

export class ContentUnavailableOfflineError extends Error {}

export function isContentUnavailableOffline(error: unknown): boolean {
  return error instanceof ContentUnavailableOfflineError || (typeof navigator !== 'undefined' && navigator.onLine === false);
}

const cache = new Map<string, Promise<unknown>>();

function fetchJsonCached<T>(url: string): Promise<T> {
  const existing = cache.get(url);
  if (existing) return existing as Promise<T>;
  const promise = fetch(url)
    .then((resp) => {
      if (resp.status === 503 && resp.headers.get('X-KV-Offline-Miss') === '1') {
        throw new ContentUnavailableOfflineError('Nội dung chưa có trên thiết bị.');
      }
      if (!resp.ok) throw new Error(`Không tải được dữ liệu ${url} (${resp.status})`);
      return resp.json() as Promise<T>;
    })
    .catch((error: unknown) => {
      cache.delete(url);
      throw error;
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
  getWhatIfIndex: () => fetchJsonCached<WhatIfIndexBundle>('/content/what-if/index.json'),
  getWhatIfGroupShard: (groupId: string) =>
    fetchJsonCached<WhatIfGroupShard>(`/content/what-if/groups/${groupId}.json`),

  async getSearchDocs(): Promise<SearchDocument[]> {
    try {
      const manifest = await fetchJsonCached<{ shards: string[] }>('/content/search/manifest.json');
      const parts = await Promise.all(manifest.shards.map((url) => fetchJsonCached<SearchDocument[]>(url)));
      return parts.flat();
    } catch {
      return fetchJsonCached<SearchDocument[]>('/content/search-index.json');
    }
  },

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

  async getWhatIfBySlugOrId(
    slugOrId: string,
  ): Promise<{ article: WhatIfArticle; group: WhatIfGroup; quizzes: QuizQuestion[]; claims: ClaimRecord[] } | null> {
    const idx = await this.getWhatIfIndex();
    const summary = idx.articles.find((a) => a.id === slugOrId || a.slug === slugOrId);
    if (!summary) return null;
    const shard = await this.getWhatIfGroupShard(summary.groupId);
    const article = shard.articles.find((a) => a.id === summary.id);
    if (!article) return null;
    const quizzes = shard.quizzes.filter((q) => q.lessonId === article.id);
    const claims = shard.claims.filter((c) => c.lessonId === article.id);
    return { article, group: shard.group, quizzes, claims };
  },

  getV2Index(): Promise<V2IndexBundle> {
    return fetchJsonCached<V2IndexBundle>('/content/v2/index.json');
  },

  getV2CategoryShard(categoryId: string): Promise<V2CategoryShard> {
    return fetchJsonCached<V2CategoryShard>(`/content/v2/categories/${categoryId}.json`);
  },

  getV2Anthologies(): Promise<AnthologyV2WithCover[]> {
    return fetchJsonCached<AnthologyV2WithCover[]>('/content/v2/anthologies.json');
  },

  async getV2StoryBySlugOrId(
    slugOrId: string,
  ): Promise<{ story: StoryV2; category: CategoryV2; summary: StoryV2Summary } | null> {
    const v2Idx = await this.getV2Index();
    const summary = v2Idx.stories.find((s) => s.id === slugOrId || s.slug === slugOrId);
    if (!summary) return null;
    const shard = await this.getV2CategoryShard(summary.categoryId);
    const story = shard.stories.find((s) => s.id === summary.id);
    if (!story) return null;
    return { story, category: shard.category, summary };
  },
};
