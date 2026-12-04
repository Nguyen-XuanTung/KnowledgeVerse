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
