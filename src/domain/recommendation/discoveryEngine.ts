import type { DifficultyLevel, Domain, LessonProgress, UserPreferences } from '../schemas/index.ts';

export interface LessonSummary {
  id: string;
  slug: string;
  title: string;
  domainId: string;
  branchId: string;
  difficulty: DifficultyLevel;
  readingMinutesQuick: number;
  readingMinutesExplore: number;
  readingMinutesDeep: number;
  heroAssetId: string;
  tags: string[];
  aliases: string[];
  isDeepDive: boolean;
  epistemicStatus: string;
  simulationId?: string;
  videoCount: number;
  quickSummary: string;
}

export interface DiscoveryRecommendation {
  lesson: LessonSummary;
  estimatedMinutes: number;
  reasonText: string;
  score: number;
}

export interface DiscoverySession {
  budgetMinutes: number;
  items: DiscoveryRecommendation[];
  totalEstimatedMinutes: number;
  dueReviewCount: number;
}

function difficultyWeight(difficulty: DifficultyLevel, completedCount: number): number {
  if (completedCount < 3) {
    return difficulty === 'discovery' ? 1.2 : difficulty === 'mechanism' ? 0.9 : 0.4;
  }
  if (completedCount < 12) {
    return difficulty === 'mechanism' ? 1.15 : difficulty === 'discovery' ? 1.0 : 0.85;
  }
  return difficulty === 'deep' ? 1.1 : 1.0;
}

function deterministicHash(seed: string): number {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) {
    h ^= seed.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0) / 4294967295;
}

export function buildDailyDiscoverySession(params: {
  lessons: LessonSummary[];
  domains: Domain[];
  progress: LessonProgress[];
  preferences: UserPreferences;
  dueReviewCount: number;
  dateKey: string;
  excludeIds?: string[];
}): DiscoverySession {
  const { lessons, domains, progress, preferences, dueReviewCount, dateKey, excludeIds = [] } = params;
  const excluded = new Set(excludeIds);
  const progressMap = new Map(progress.map((p) => [p.lessonId, p]));
  const domainById = new Map(domains.map((d) => [d.id, d]));

  const readLessons = progress.filter((p) => p.readCompleted).map((p) => p.lessonId);
  const readSet = new Set(readLessons);
  const readDomains = new Set<string>();
  const recentTags = new Set<string>();
  let lastReadLesson: LessonSummary | undefined;

  for (const lesson of lessons) {
    if (readSet.has(lesson.id)) {
      readDomains.add(lesson.domainId);
      lesson.tags.forEach((t) => recentTags.add(t));
      lastReadLesson = lesson;
    }
  }

  const budget = preferences.dailyMinutes;
  const maxItems = budget <= 3 ? 1 : budget <= 5 ? 2 : budget <= 10 ? 3 : budget <= 15 ? 4 : budget <= 30 ? 6 : 8;

  const candidates = lessons.filter((lesson) => {
    if (excluded.has(lesson.id)) return false;
    if (preferences.mutedTopicIds.includes(lesson.id) || preferences.mutedTopicIds.includes(lesson.domainId)) {
      return false;
    }
    return true;
  });

  const scored = candidates.map((lesson) => {
    const p = progressMap.get(lesson.id);
    const isUnread = !p || !p.readCompleted;
    const isUnexploredDomain = !readDomains.has(lesson.domainId);
    const isPreferred = preferences.preferredDomainIds.includes(lesson.domainId);
    const isBoosted = preferences.boostedTopicIds.includes(lesson.id) || preferences.boostedTopicIds.includes(lesson.domainId);
    const tagOverlap = lesson.tags.filter((t) => recentTags.has(t)).length;

    let score = 0;
    if (isUnread) score += 4.0;
    else score -= 3.5;

    if (p && !p.readCompleted && p.scrollRatio > 0.05) score += 3.0;
    if (isUnexploredDomain) score += 2.2;
    if (isPreferred) score += 1.6;
    if (isBoosted) score += 2.4;
    score += Math.min(2.0, tagOverlap * 0.6);
    score *= difficultyWeight(lesson.difficulty, readSet.size);
    score += deterministicHash(`${dateKey}:${lesson.id}`) * 1.1;

    const domainTitle = domainById.get(lesson.domainId)?.title ?? 'lĩnh vực mới';
    let reasonText = `Mở rộng góc nhìn trong ${domainTitle.toLowerCase()}.`;
    if (p && !p.readCompleted && p.scrollRatio > 0.05) {
      reasonText = 'Bạn đang đọc dở bài này trong phiên trước.';
    } else if (isBoosted) {
      reasonText = `Được ưu tiên theo chủ đề bạn đã chọn thêm trong ${domainTitle.toLowerCase()}.`;
    } else if (lastReadLesson && tagOverlap > 0 && lastReadLesson.id !== lesson.id) {
      reasonText = `Liên quan trực tiếp tới bài "${lastReadLesson.title}" bạn vừa xem.`;
    } else if (isUnexploredDomain) {
      reasonText = `Hôm nay bạn chưa khám phá lĩnh vực ${domainTitle.toLowerCase()}.`;
    } else if (lesson.simulationId) {
      reasonText = `Có mô phỏng tương tác đi kèm để tự kiểm chứng cơ chế.`;
    }

    const estMin = budget <= 5 ? lesson.readingMinutesQuick : lesson.readingMinutesExplore;
    return { lesson, score, reasonText, estimatedMinutes: estMin };
  });

  // Maximal Marginal Relevance style selection enforcing cross-domain diversity
  const selected: DiscoveryRecommendation[] = [];
  const usedDomains = new Map<string, number>();
  let totalMinutes = 0;

  const pool = [...scored].sort((a, b) => b.score - a.score);
  while (selected.length < maxItems && pool.length > 0) {
    let bestIdx = 0;
    let bestAdjusted = -Infinity;

    for (let i = 0; i < Math.min(pool.length, 40); i++) {
      const item = pool[i]!;
      const domainPenalty = (usedDomains.get(item.lesson.domainId) ?? 0) * 3.2;
      const adjusted = item.score - domainPenalty;
      if (adjusted > bestAdjusted) {
        bestAdjusted = adjusted;
        bestIdx = i;
      }
    }

    const chosen = pool.splice(bestIdx, 1)[0]!;
    if (selected.length > 0 && totalMinutes + chosen.estimatedMinutes > budget + 3) {
      continue;
    }
    selected.push(chosen);
    totalMinutes += chosen.estimatedMinutes;
    usedDomains.set(chosen.lesson.domainId, (usedDomains.get(chosen.lesson.domainId) ?? 0) + 1);
  }

  return {
    budgetMinutes: budget,
    items: selected,
    totalEstimatedMinutes: totalMinutes,
    dueReviewCount,
  };
}

export function pickRandomDiscovery(
  lessons: LessonSummary[],
  recentIds: string[],
  mutedIds: string[],
  seed: string,
): LessonSummary | null {
  const recentSet = new Set(recentIds);
  const mutedSet = new Set(mutedIds);
  const pool = lessons.filter((l) => !recentSet.has(l.id) && !mutedSet.has(l.id) && !mutedSet.has(l.domainId));
  const fallback = lessons.filter((l) => !mutedSet.has(l.id));
  const candidates = pool.length > 0 ? pool : fallback;
  if (candidates.length === 0) return null;
  const idx = Math.floor(deterministicHash(seed) * candidates.length);
  return candidates[idx] ?? candidates[0] ?? null;
}

export type DiscoveryFilterMode =
  | 'any'
  | 'what_if_only'
  | 'unread_only'
  | 'under_5min'
  | 'has_video'
  | 'has_simulation'
  | 'preferred_domain'
  | 'unexplored_domain';

export interface UniversalDiscoveryItem {
  id: string;
  kind: 'lesson' | 'what_if';
  title: string;
  route: string;
  domainId: string;
  readingMinutesExplore: number;
  videoCount: number;
  hasSimulation: boolean;
  summary: string;
}

export interface RandomDiscoveryOutcome {
  item: UniversalDiscoveryItem | null;
  poolExhausted: boolean;
  availableCount: number;
  message?: string;
}

export function pickRandomContent(params: {
  items: UniversalDiscoveryItem[];
  progress: LessonProgress[];
  preferences: UserPreferences;
  filter: DiscoveryFilterMode;
  recentSessionIds: string[];
  seed: string;
  allowRevisitRead?: boolean;
}): RandomDiscoveryOutcome {
  const { items, progress, preferences, filter, recentSessionIds, seed, allowRevisitRead = false } = params;
  const muted = new Set(preferences.mutedTopicIds);
  const readIds = new Set(
    progress
      .filter((p) => p.readingStatus === 'read' || p.readCompleted)
      .map((p) => p.lessonId),
  );
  const exploredDomains = new Set<string>();
  for (const item of items) {
    if (readIds.has(item.id)) exploredDomains.add(item.domainId);
  }
  const preferred = new Set(preferences.preferredDomainIds);
  const recentSet = new Set(recentSessionIds);

  const byMode = items.filter((item) => {
    if (muted.has(item.id) || muted.has(item.domainId)) return false;
    if (filter === 'what_if_only' && item.kind !== 'what_if') return false;
    if (filter === 'unread_only' && readIds.has(item.id)) return false;
    if (filter === 'under_5min' && item.readingMinutesExplore > 5) return false;
    if (filter === 'has_video' && item.videoCount === 0) return false;
    if (filter === 'has_simulation' && !item.hasSimulation) return false;
    if (filter === 'preferred_domain' && preferred.size > 0 && !preferred.has(item.domainId)) return false;
    if (filter === 'unexplored_domain' && exploredDomains.has(item.domainId)) return false;
    return true;
  });

  if (byMode.length === 0) {
    return {
      item: null,
      poolExhausted: true,
      availableCount: 0,
      message: 'Bạn đã khám phá hết tập bài trong bộ lọc hiện tại. Hãy thử mở rộng bộ lọc hoặc chuyển sang "Tất cả chủ đề".',
    };
  }

  const unreadFresh = byMode.filter((i) => !readIds.has(i.id) && !recentSet.has(i.id));
  const unreadAny = byMode.filter((i) => !readIds.has(i.id));
  const unseenInSession = byMode.filter((i) => !recentSet.has(i.id));

  let pool: UniversalDiscoveryItem[] = [];
  if (unreadFresh.length > 0) {
    pool = unreadFresh;
  } else if (unreadAny.length > 0) {
    pool = unreadAny;
  } else if (!allowRevisitRead && filter !== 'unread_only') {
    return {
      item: null,
      poolExhausted: true,
      availableCount: byMode.length,
      message: `Bạn đã đọc toàn bộ ${byMode.length} bài trong bộ lọc này. Bạn có thể chọn "Khám phá lại cả bài đã đọc" hoặc đổi bộ lọc.`,
    };
  } else if (allowRevisitRead) {
    pool = unseenInSession.length > 0 ? unseenInSession : byMode;
  }

  if (pool.length === 0) {
    return {
      item: null,
      poolExhausted: true,
      availableCount: 0,
      message: 'Không còn bài chưa đọc phù hợp trong bộ lọc này.',
    };
  }

  // Prefer domains not yet represented in recentSessionIds for diversity
  const recentDomains = new Set(
    recentSessionIds
      .map((id) => items.find((i) => i.id === id)?.domainId)
      .filter((d): d is string => Boolean(d)),
  );
  const diversePool = pool.filter((i) => !recentDomains.has(i.domainId));
  const finalPool = diversePool.length > 0 ? diversePool : pool;

  const idx = Math.floor(deterministicHash(seed) * finalPool.length);
  return {
    item: finalPool[idx] ?? finalPool[0] ?? null,
    poolExhausted: false,
    availableCount: pool.length,
  };
}

export interface V2SurpriseCandidate {
  id: string;
  slug: string;
  title: string;
  dek: string;
  categoryId: string;
  format: 'quick_read' | 'story' | 'deep_explore';
  readingMinutes: number;
  heroAssetId?: string;
}

export interface PickSurpriseStoryParams<T extends V2SurpriseCandidate> {
  stories: T[];
  recentStoryIds: string[];
  readStoryIds: Set<string>;
  categoryId?: string | 'all';
  format?: 'quick_read' | 'story' | 'deep_explore' | 'all';
  maxMinutes?: number;
  seed: string;
}

/** Pick an intriguing unread KnowledgeVerse 2.0 story across categories, preferring variety. */
export function pickSurpriseStory<T extends V2SurpriseCandidate>(
  params: PickSurpriseStoryParams<T>,
): { story: T | null; exhaustedFilter: boolean } {
  const { stories, recentStoryIds, readStoryIds, categoryId, format, maxMinutes, seed } = params;
  const filtered = stories.filter((s) => {
    if (categoryId && categoryId !== 'all' && s.categoryId !== categoryId) return false;
    if (format && format !== 'all' && s.format !== format) return false;
    if (typeof maxMinutes === 'number' && s.readingMinutes > maxMinutes) return false;
    return true;
  });

  if (filtered.length === 0) {
    return { story: null, exhaustedFilter: true };
  }

  const recentSet = new Set(recentStoryIds);
  const recentCategories = new Set(
    recentStoryIds
      .map((id) => stories.find((s) => s.id === id)?.categoryId)
      .filter((c): c is string => Boolean(c)),
  );

  const unreadFresh = filtered.filter((s) => !readStoryIds.has(s.id) && !recentSet.has(s.id));
  const unreadAny = filtered.filter((s) => !readStoryIds.has(s.id));
  const unseenAny = filtered.filter((s) => !recentSet.has(s.id));

  const basePool =
    unreadFresh.length > 0
      ? unreadFresh
      : unreadAny.length > 0
        ? unreadAny
        : unseenAny.length > 0
          ? unseenAny
          : filtered;

  const diversePool = basePool.filter((s) => !recentCategories.has(s.categoryId));
  const finalPool = diversePool.length > 0 ? diversePool : basePool;

  const idx = Math.floor(deterministicHash(seed) * finalPool.length);
  return {
    story: finalPool[idx] ?? finalPool[0] ?? null,
    exhaustedFilter: false,
  };
}
