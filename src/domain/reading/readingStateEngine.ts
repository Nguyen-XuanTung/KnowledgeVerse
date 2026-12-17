import type {
  ContentItemTypeSchema,
  LessonProgress,
  MasteryStage,
  ReadingStatusSchema,
} from '../schemas/user.ts';
import type { z } from 'zod';

export type ContentItemType = z.infer<typeof ContentItemTypeSchema>;
export type ReadingStatus = z.infer<typeof ReadingStatusSchema>;
export type ReadingLayer = 'quick' | 'explore' | 'deep';

const STAGE_RANK: Record<MasteryStage, number> = {
  unread: 0,
  read: 1,
  recognized: 2,
  understood: 3,
  retained: 4,
  applied: 5,
};

export function inferContentType(contentId: string): ContentItemType {
  if (contentId.startsWith('st-')) return 'story';
  if (contentId.startsWith('ant-')) return 'anthology';
  if (contentId.startsWith('wi-')) return 'what_if';
  if (contentId.startsWith('les-dd-')) return 'deep_dive';
  if (contentId.startsWith('myth-')) return 'myth';
  if (contentId.startsWith('bq-')) return 'big_question';
  return 'lesson';
}

export function resolveReadingStatus(record?: LessonProgress): ReadingStatus {
  if (!record) return 'unread';
  if (record.readingStatus) return record.readingStatus;
  if (record.readCompleted) return 'read';
  if (record.scrollRatio > 0.04 || (record.activeSeconds ?? 0) >= 5) return 'in_progress';
  return 'unread';
}

export function isContentUpdatedSinceRead(record: LessonProgress | undefined, currentRevision?: string): boolean {
  if (!record || !currentRevision) return false;
  if (resolveReadingStatus(record) !== 'read') return false;
  return Boolean(record.contentRevision && record.contentRevision !== currentRevision);
}

function preserveHigherStage(prev: LessonProgress | undefined, candidate: MasteryStage): MasteryStage {
  if (!prev) return candidate;
  return STAGE_RANK[prev.stage] > STAGE_RANK[candidate] ? prev.stage : candidate;
}

export function recordReadingSessionProgress(
  prev: LessonProgress | undefined,
  params: {
    contentId: string;
    contentType?: ContentItemType;
    layer: ReadingLayer;
    scrollRatio: number;
    deltaActiveSeconds?: number;
    contentRevision?: string;
    autoMarkRead?: boolean;
    nowIso?: string;
  },
): LessonProgress {
  const nowIso = params.nowIso ?? new Date().toISOString();
  const contentType = params.contentType ?? prev?.contentType ?? inferContentType(params.contentId);
  const clampedRatio = Number(Math.min(1, Math.max(0, params.scrollRatio)).toFixed(2));
  const nextActiveSeconds = Math.min(864_000, Math.max(0, (prev?.activeSeconds ?? 0) + (params.deltaActiveSeconds ?? 0)));
  const prevStatus = resolveReadingStatus(prev);

  // Determine revisit increment if lastOpenedAt was > 30 minutes ago
  const lastOpenedMs = prev?.lastOpenedAt ? Date.parse(prev.lastOpenedAt) : NaN;
  const nowMs = Date.parse(nowIso);
  const isNewSession = Number.isFinite(lastOpenedMs) && Number.isFinite(nowMs) && nowMs - lastOpenedMs > 30 * 60 * 1000;
  const revisitCount = (prev?.revisitCount ?? 0) + (isNewSession && prevStatus !== 'unread' ? 1 : 0);

  // Auto-mark completed only if opted in AND both scrollRatio >= 0.85 AND foreground activeSeconds >= 25
  const meetsAutoComplete = Boolean(params.autoMarkRead) && clampedRatio >= 0.85 && nextActiveSeconds >= 25;
  const wasManuallyUnmarked = prev?.statusOrigin === 'manual' && prevStatus === 'unread';
  const hasRealEngagement = clampedRatio >= 0.04 || (params.deltaActiveSeconds ?? 0) >= 5;

  let nextStatus: ReadingStatus = prevStatus;
  let nextCompleted = Boolean(prev?.readCompleted);
  let statusOrigin = prev?.statusOrigin ?? 'auto';
  let completedAt = prev?.completedAt;

  if (prevStatus === 'read') {
    nextStatus = 'read';
    nextCompleted = true;
  } else if (meetsAutoComplete && (!wasManuallyUnmarked || (params.deltaActiveSeconds ?? 0) >= 25)) {
    nextStatus = 'read';
    nextCompleted = true;
    statusOrigin = 'auto';
    completedAt = completedAt ?? nowIso;
  } else if (hasRealEngagement) {
    nextStatus = 'in_progress';
    nextCompleted = false;
    statusOrigin = 'auto';
  }

  const layerSet = new Set<ReadingLayer>(prev?.completedLayers ?? []);
  if (nextStatus === 'read' || clampedRatio >= 0.8) {
    layerSet.add(params.layer);
  }

  const prevScrollRatio = prev?.scrollRatio ?? 0;
  const nextScrollRatio =
    (prevStatus === 'read' && clampedRatio === 0) ||
    (prevScrollRatio > 0.1 && clampedRatio < 0.05 && (params.deltaActiveSeconds ?? 0) < 5)
      ? prevScrollRatio
      : clampedRatio;

  return {
    ...prev,
    lessonId: params.contentId,
    contentType,
    readingStatus: nextStatus,
    statusOrigin,
    stage: preserveHigherStage(prev, nextCompleted ? 'read' : 'unread'),
    lastLayer: params.layer,
    completedLayers: Array.from(layerSet),
    scrollRatio: nextScrollRatio,
    readCompleted: nextCompleted,
    readAgain: prev?.readAgain ?? false,
    favorite: prev?.favorite ?? false,
    firstOpenedAt: prev?.firstOpenedAt ?? nowIso,
    lastOpenedAt: nowIso,
    completedAt,
    activeSeconds: nextActiveSeconds,
    revisitCount,
    contentRevision: params.contentRevision ?? prev?.contentRevision,
    updatedAt: nowIso,
  };
}

export function markContentAsRead(
  prev: LessonProgress | undefined,
  params: {
    contentId: string;
    contentType?: ContentItemType;
    layer?: ReadingLayer;
    contentRevision?: string;
    nowIso?: string;
  },
): LessonProgress {
  const nowIso = params.nowIso ?? new Date().toISOString();
  const layer = params.layer ?? prev?.lastLayer ?? 'explore';
  const layerSet = new Set<ReadingLayer>(prev?.completedLayers ?? []);
  layerSet.add(layer);

  return {
    ...prev,
    lessonId: params.contentId,
    contentType: params.contentType ?? prev?.contentType ?? inferContentType(params.contentId),
    readingStatus: 'read',
    statusOrigin: 'manual',
    manualStatusAt: nowIso,
    stage: preserveHigherStage(prev, 'read'),
    lastLayer: layer,
    completedLayers: Array.from(layerSet),
    scrollRatio: Math.max(prev?.scrollRatio ?? 0, 1),
    readCompleted: true,
    readAgain: prev?.readAgain ?? false,
    favorite: prev?.favorite ?? false,
    firstOpenedAt: prev?.firstOpenedAt ?? nowIso,
    lastOpenedAt: nowIso,
    completedAt: prev?.completedAt ?? nowIso,
    activeSeconds: prev?.activeSeconds ?? 0,
    revisitCount: prev?.revisitCount ?? 0,
    contentRevision: params.contentRevision ?? prev?.contentRevision,
    updatedAt: nowIso,
  };
}

export function markContentAsUnread(
  prev: LessonProgress | undefined,
  params: {
    contentId: string;
    contentType?: ContentItemType;
    nowIso?: string;
  },
): LessonProgress {
  const nowIso = params.nowIso ?? new Date().toISOString();
  const prevQuizMastered = prev && STAGE_RANK[prev.stage] >= STAGE_RANK.recognized ? prev.stage : 'unread';

  return {
    ...prev,
    lessonId: params.contentId,
    contentType: params.contentType ?? prev?.contentType ?? inferContentType(params.contentId),
    readingStatus: 'unread',
    statusOrigin: 'manual',
    manualStatusAt: nowIso,
    stage: prevQuizMastered,
    lastLayer: prev?.lastLayer ?? 'explore',
    completedLayers: [],
    scrollRatio: 0,
    readCompleted: false,
    readAgain: prev?.readAgain ?? false,
    favorite: prev?.favorite ?? false,
    firstOpenedAt: prev?.firstOpenedAt ?? nowIso,
    lastOpenedAt: nowIso,
    completedAt: prev?.completedAt,
    activeSeconds: prev?.activeSeconds ?? 0,
    revisitCount: prev?.revisitCount ?? 0,
    contentRevision: prev?.contentRevision,
    updatedAt: nowIso,
  };
}

export function toggleReadAgain(
  prev: LessonProgress | undefined,
  contentId: string,
  nowIso = new Date().toISOString(),
): LessonProgress {
  const status = resolveReadingStatus(prev);
  return {
    ...prev,
    lessonId: contentId,
    contentType: prev?.contentType ?? inferContentType(contentId),
    readingStatus: status,
    statusOrigin: prev?.statusOrigin ?? 'manual',
    stage: prev?.stage ?? (status === 'read' ? 'read' : 'unread'),
    lastLayer: prev?.lastLayer ?? 'explore',
    completedLayers: prev?.completedLayers ?? [],
    scrollRatio: prev?.scrollRatio ?? 0,
    readCompleted: status === 'read',
    readAgain: !(prev?.readAgain ?? false),
    favorite: prev?.favorite ?? false,
    firstOpenedAt: prev?.firstOpenedAt ?? nowIso,
    lastOpenedAt: nowIso,
    updatedAt: nowIso,
  };
}

export function toggleFavorite(
  prev: LessonProgress | undefined,
  contentId: string,
  nowIso = new Date().toISOString(),
): LessonProgress {
  const status = resolveReadingStatus(prev);
  return {
    ...prev,
    lessonId: contentId,
    contentType: prev?.contentType ?? inferContentType(contentId),
    readingStatus: status,
    statusOrigin: prev?.statusOrigin ?? 'manual',
    stage: prev?.stage ?? (status === 'read' ? 'read' : 'unread'),
    lastLayer: prev?.lastLayer ?? 'explore',
    completedLayers: prev?.completedLayers ?? [],
    scrollRatio: prev?.scrollRatio ?? 0,
    readCompleted: status === 'read',
    readAgain: prev?.readAgain ?? false,
    favorite: !(prev?.favorite ?? false),
    firstOpenedAt: prev?.firstOpenedAt ?? nowIso,
    lastOpenedAt: nowIso,
    updatedAt: nowIso,
  };
}

export interface ReadingOverviewStats {
  totalCatalogItems: number;
  totalRead: number;
  totalInProgress: number;
  totalUnread: number;
  whatIfRead: number;
  whatIfTotal: number;
  lessonsRead: number;
  lessonsTotal: number;
  readAgainCount: number;
  exploredDomainCount: number;
  estimatedActiveMinutes: number;
  readLast7Days: number;
}

export function computeReadingOverviewStats(params: {
  progress: LessonProgress[];
  lessons: Array<{ id: string; domainId: string }>;
  whatIfItems: Array<{ id: string; primaryDomainId: string }>;
  stories?: Array<{ id: string }>;
  nowIso?: string;
}): ReadingOverviewStats {
  const nowMs = Date.parse(params.nowIso ?? new Date().toISOString());
  const sevenDaysMs = 7 * 24 * 60 * 60 * 1000;
  const domainById = new Map<string, string>();
  for (const l of params.lessons) domainById.set(l.id, l.domainId);
  for (const w of params.whatIfItems) domainById.set(w.id, w.primaryDomainId);

  const progMap = new Map(params.progress.map((p) => [p.lessonId, p]));
  let totalRead = 0;
  let totalInProgress = 0;
  let whatIfRead = 0;
  let lessonsRead = 0;
  let readAgainCount = 0;
  let readLast7Days = 0;
  let totalActiveSeconds = 0;
  const exploredDomains = new Set<string>();
  const catalogIds = new Set([...params.lessons, ...params.whatIfItems, ...(params.stories ?? [])].map(({ id }) => id));

  for (const p of progMap.values()) {
    totalActiveSeconds += p.activeSeconds ?? 0;
    if (p.readAgain) readAgainCount++;
    const status = resolveReadingStatus(p);
    const dom = domainById.get(p.lessonId);
    if (status === 'read') {
      if (catalogIds.has(p.lessonId)) totalRead++;
      if (p.lessonId.startsWith('wi-') || p.contentType === 'what_if') whatIfRead++;
      else if (domainById.has(p.lessonId)) lessonsRead++;
      if (dom) exploredDomains.add(dom);
      const compMs = p.completedAt ? Date.parse(p.completedAt) : Date.parse(p.updatedAt);
      if (Number.isFinite(nowMs) && Number.isFinite(compMs) && nowMs - compMs <= sevenDaysMs) {
        readLast7Days++;
      }
    } else if (status === 'in_progress') {
      if (catalogIds.has(p.lessonId)) totalInProgress++;
      if (dom) exploredDomains.add(dom);
    }
  }

  const totalCatalogItems = catalogIds.size;
  return {
    totalCatalogItems,
    totalRead,
    totalInProgress,
    totalUnread: Math.max(0, totalCatalogItems - totalRead - totalInProgress),
    whatIfRead,
    whatIfTotal: params.whatIfItems.length,
    lessonsRead,
    lessonsTotal: params.lessons.length,
    readAgainCount,
    exploredDomainCount: exploredDomains.size,
    estimatedActiveMinutes: Math.round(totalActiveSeconds / 60),
    readLast7Days,
  };
}
