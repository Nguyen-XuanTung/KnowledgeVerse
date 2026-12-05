import { describe, expect, it } from 'vitest';
import {
  computeReadingOverviewStats,
  inferContentType,
  isContentUpdatedSinceRead,
  markContentAsRead,
  markContentAsUnread,
  recordReadingSessionProgress,
  resolveReadingStatus,
  toggleFavorite,
  toggleReadAgain,
} from '../../src/domain/reading/readingStateEngine.ts';
import type { LessonProgress } from '../../src/domain/schemas/user.ts';
import { mergeSyncRecords, type SyncRecord } from '../../src/domain/sync/syncEngine.ts';
import { DEFAULT_PREFERENCES, mergeBackupData } from '../../src/infrastructure/db.ts';
import { UserBackupBundleSchema, type UserBackupBundle } from '../../src/domain/schemas/user.ts';

describe('Reading State Engine & Conflict-Safe Sync', () => {
  it('infers content types and resolves explicit vs legacy reading states', () => {
    expect(inferContentType('wi-01-001')).toBe('what_if');
    expect(inferContentType('les-dd-01')).toBe('deep_dive');
    expect(inferContentType('myth-01')).toBe('myth');
    expect(inferContentType('bq-01')).toBe('big_question');
    expect(inferContentType('les-01-01')).toBe('lesson');

    expect(resolveReadingStatus(undefined)).toBe('unread');
    expect(
      resolveReadingStatus({
        lessonId: 'wi-01-001',
        stage: 'unread',
        lastLayer: 'explore',
        scrollRatio: 0.25,
        readCompleted: false,
        activeSeconds: 8,
        updatedAt: '2026-12-05T08:00:00Z',
      }),
    ).toBe('in_progress');
    expect(
      resolveReadingStatus({
        lessonId: 'wi-01-001',
        stage: 'read',
        lastLayer: 'deep',
        scrollRatio: 1,
        readCompleted: true,
        updatedAt: '2026-12-05T08:00:00Z',
      }),
    ).toBe('read');
  });

  it('transitions unread -> in_progress -> read with opt-in autoMarkRead thresholds and revisit tracking', () => {
    const t0 = '2026-12-05T08:00:00.000Z';
    const opened = recordReadingSessionProgress(undefined, {
      contentId: 'wi-01-001',
      layer: 'explore',
      scrollRatio: 0.5,
      deltaActiveSeconds: 12,
      contentRevision: '1.2.0',
      autoMarkRead: true,
      nowIso: t0,
    });
    expect(opened.readingStatus).toBe('in_progress');
    expect(opened.readCompleted).toBe(false);
    expect(opened.activeSeconds).toBe(12);
    expect(opened.revisitCount).toBe(0);

    // High scroll alone without >=25s foreground time does NOT auto-mark read
    const shallowFastScroll = recordReadingSessionProgress(opened, {
      contentId: 'wi-01-001',
      layer: 'explore',
      scrollRatio: 0.92,
      deltaActiveSeconds: 4,
      autoMarkRead: true,
      nowIso: '2026-12-05T08:01:00.000Z',
    });
    expect(shallowFastScroll.readingStatus).toBe('in_progress');
    expect(shallowFastScroll.readCompleted).toBe(false);

    // Reaching >=0.85 scroll AND >=25 total activeSeconds after >30 min counts revisit & completes read
    const completed = recordReadingSessionProgress(shallowFastScroll, {
      contentId: 'wi-01-001',
      layer: 'deep',
      scrollRatio: 0.9,
      deltaActiveSeconds: 15,
      contentRevision: '1.2.0',
      autoMarkRead: true,
      nowIso: '2026-12-05T08:40:00.000Z',
    });
    expect(completed.readingStatus).toBe('read');
    expect(completed.readCompleted).toBe(true);
    expect(completed.revisitCount).toBe(1);
    expect(completed.completedLayers).toEqual(expect.arrayContaining(['explore', 'deep']));
    expect(isContentUpdatedSinceRead(completed, '1.2.0')).toBe(false);
    expect(isContentUpdatedSinceRead(completed, '1.3.0')).toBe(true);
  });

  it('supports manual read/unmark, preserves higher quiz mastery stage, and toggles readAgain/favorite', () => {
    const marked = markContentAsRead(
      {
        lessonId: 'wi-01-002',
        stage: 'understood',
        lastLayer: 'explore',
        scrollRatio: 0.4,
        readCompleted: false,
        updatedAt: '2026-12-05T08:00:00.000Z',
      },
      {
        contentId: 'wi-01-002',
        layer: 'deep',
        contentRevision: '1.2.0',
        nowIso: '2026-12-05T08:10:00.000Z',
      },
    );
    expect(marked.readingStatus).toBe('read');
    expect(marked.statusOrigin).toBe('manual');
    expect(marked.stage).toBe('understood');

    const unmarked = markContentAsUnread(marked, {
      contentId: 'wi-01-002',
      nowIso: '2026-12-05T08:12:00.000Z',
    });
    expect(unmarked.readingStatus).toBe('unread');
    expect(unmarked.readCompleted).toBe(false);
    expect(unmarked.statusOrigin).toBe('manual');
    expect(unmarked.manualStatusAt).toBe('2026-12-05T08:12:00.000Z');
    expect(unmarked.stage).toBe('understood');

    const again = toggleReadAgain(unmarked, 'wi-01-002');
    expect(again.readAgain).toBe(true);
    const fav = toggleFavorite(again, 'wi-01-002');
    expect(fav.favorite).toBe(true);
  });

  it('computes overview statistics accurately across core lessons and What If? items', () => {
    const progress: LessonProgress[] = [
      markContentAsRead(undefined, {
        contentId: 'wi-01-001',
        contentType: 'what_if',
        nowIso: '2026-12-05T07:00:00.000Z',
      }),
      {
        ...recordReadingSessionProgress(undefined, {
          contentId: 'les-02-01',
          layer: 'explore',
          scrollRatio: 0.4,
          deltaActiveSeconds: 180,
          nowIso: '2026-12-05T07:30:00.000Z',
        }),
        readAgain: true,
      },
    ];
    const stats = computeReadingOverviewStats({
      progress,
      lessons: [
        { id: 'les-02-01', domainId: 'dom-02' },
        { id: 'les-03-01', domainId: 'dom-03' },
      ],
      whatIfItems: [
        { id: 'wi-01-001', primaryDomainId: 'dom-02' },
        { id: 'wi-02-001', primaryDomainId: 'dom-05' },
      ],
      nowIso: '2026-12-05T09:00:00.000Z',
    });

    expect(stats.totalCatalogItems).toBe(4);
    expect(stats.totalRead).toBe(1);
    expect(stats.whatIfRead).toBe(1);
    expect(stats.totalInProgress).toBe(1);
    expect(stats.totalUnread).toBe(2);
    expect(stats.readAgainCount).toBe(1);
    expect(stats.exploredDomainCount).toBe(1);
    expect(stats.estimatedActiveMinutes).toBe(3);
    expect(stats.readLast7Days).toBe(1);
  });

  it('resolves multi-device sync conflicts preferring newer manual unmark over auto-progress while preserving activeSeconds', () => {
    const autoReadRemote: SyncRecord = {
      itemKey: 'progress:wi-01-001',
      itemType: 'progress',
      payloadJson: JSON.stringify({
        lessonId: 'wi-01-001',
        contentType: 'what_if',
        readingStatus: 'read',
        statusOrigin: 'auto',
        stage: 'read',
        lastLayer: 'explore',
        completedLayers: ['explore'],
        scrollRatio: 0.9,
        readCompleted: true,
        firstOpenedAt: '2026-12-05T07:00:00.000Z',
        activeSeconds: 45,
        updatedAt: '2026-12-05T08:00:00.000Z',
      }),
      updatedAt: '2026-12-05T08:00:00.000Z',
      deleted: false,
    };

    const manualUnreadLocal: SyncRecord = {
      itemKey: 'progress:wi-01-001',
      itemType: 'progress',
      payloadJson: JSON.stringify({
        lessonId: 'wi-01-001',
        contentType: 'what_if',
        readingStatus: 'unread',
        statusOrigin: 'manual',
        manualStatusAt: '2026-12-05T08:02:00.000Z',
        stage: 'unread',
        lastLayer: 'explore',
        completedLayers: [],
        scrollRatio: 0,
        readCompleted: false,
        firstOpenedAt: '2026-12-05T07:10:00.000Z',
        activeSeconds: 15,
        updatedAt: '2026-12-05T08:02:00.000Z',
      }),
      updatedAt: '2026-12-05T08:02:00.000Z',
      deleted: false,
    };

    const merged = mergeSyncRecords([manualUnreadLocal], [autoReadRemote]);
    expect(merged).toHaveLength(1);
    const mergedPayload = JSON.parse(merged[0]!.payloadJson) as LessonProgress;
    expect(mergedPayload.readingStatus).toBe('unread');
    expect(mergedPayload.readCompleted).toBe(false);
    expect(mergedPayload.statusOrigin).toBe('manual');
    expect(mergedPayload.scrollRatio).toBe(0);
    expect(mergedPayload.completedLayers).toEqual([]);
    expect(mergedPayload.activeSeconds).toBe(45);
    expect(mergedPayload.firstOpenedAt).toBe('2026-12-05T07:00:00.000Z');
  });

  it('merges v1.1 JSON backup bundles safely preserving manual reading state, notes, quizAttempts & collections without secrets', () => {
    const incomingRaw = {
      backupVersion: '1.1.0',
      exportedAt: '2026-12-05T10:00:00.000Z',
      preferences: { ...DEFAULT_PREFERENCES, readerSurface: 'sepia' as const, updatedAt: '2026-12-05T10:00:00.000Z' },
      progress: [
        markContentAsRead(undefined, {
          contentId: 'wi-02-001',
          contentType: 'what_if',
          nowIso: '2026-12-05T09:00:00.000Z',
        }),
      ],
      srsCards: [],
      notes: [
        {
          id: 'note-merge',
          lessonId: 'wi-01-001',
          noteText: 'Ghi chú từ máy cũ',
          createdAt: '2026-12-05T08:00:00.000Z',
          updatedAt: '2026-12-05T08:30:00.000Z',
        },
      ],
      collections: [
        {
          id: 'col-weird',
          title: 'Những điều kỳ lạ',
          isDefault: true,
          lessonIds: ['wi-02-001'],
          videoIds: [],
          questionIds: [],
          updatedAt: '2026-12-05T09:00:00.000Z',
        },
      ],
      bookmarks: [{ id: 'wi-02-001', kind: 'what_if' as const, updatedAt: '2026-12-05T09:00:00.000Z' }],
      watchLaterVideoIds: ['K0-GxoJ_Pcg'],
      watchedVideoIds: [],
      quizAttempts: [
        {
          id: 'qa-1',
          questionId: 'quiz-wi-01-001-1',
          lessonId: 'wi-01-001',
          isCorrect: true,
          skillTested: 'causal_mechanism',
          answeredAt: '2026-12-05T09:05:00.000Z',
        },
      ],
    };

    const incoming: UserBackupBundle = UserBackupBundleSchema.parse(incomingRaw);
    expect(JSON.stringify(incoming)).not.toMatch(/passwordHash|csrfToken|AUTH_SECRET/);

    const merged = mergeBackupData(
      {
        preferences: DEFAULT_PREFERENCES,
        progress: [
          markContentAsUnread(undefined, {
            contentId: 'wi-01-001',
            contentType: 'what_if',
            nowIso: '2026-12-05T09:30:00.000Z',
          }),
        ],
        srsCards: [],
        notes: [
          {
            id: 'note-merge',
            lessonId: 'wi-01-001',
            noteText: 'Ghi chú mới trên máy này',
            createdAt: '2026-12-05T08:00:00.000Z',
            updatedAt: '2026-12-05T09:15:00.000Z',
          },
        ],
        collections: [
          {
            id: 'col-weird',
            title: 'Những điều kỳ lạ',
            isDefault: true,
            lessonIds: ['wi-01-001'],
            videoIds: [],
            questionIds: [],
            updatedAt: '2026-12-05T08:40:00.000Z',
          },
        ],
        bookmarks: [{ id: 'wi-01-001', kind: 'what_if', updatedAt: '2026-12-05T08:40:00.000Z' }],
        videoStates: [],
        quizAttempts: [],
      },
      incoming,
    );

    expect(merged.progress.map((p) => p.lessonId).sort()).toEqual(['wi-01-001', 'wi-02-001']);
    expect(merged.notes[0]?.noteText).toContain('Ghi chú mới trên máy này');
    expect(merged.notes[0]?.noteText).toContain('[Bản ghi thiết bị khác]: Ghi chú từ máy cũ');
    expect(merged.collections[0]?.lessonIds.sort()).toEqual(['wi-01-001', 'wi-02-001']);
    expect(merged.bookmarks).toHaveLength(2);
    expect(merged.quizAttempts).toHaveLength(1);
    expect(merged.preferences.readerSurface).toBe('sepia');
  });
});
