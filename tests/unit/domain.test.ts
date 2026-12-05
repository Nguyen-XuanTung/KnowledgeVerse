import { describe, expect, it } from 'vitest';
import { findConceptualPath, validatePrerequisiteDag } from '../../src/domain/graph/knowledgeGraph.ts';
import { computeMasteryStage, getDueSrsCards, gradeQuizAnswer, updateSrsCard } from '../../src/domain/memory/memoryEngine.ts';
import { buildDailyDiscoverySession, pickRandomDiscovery, type LessonSummary } from '../../src/domain/recommendation/discoveryEngine.ts';
import { KnowledgeSearchIndex, stripVietnameseDiacritics } from '../../src/domain/search/searchEngine.ts';
import { mergeSyncRecords } from '../../src/domain/sync/syncEngine.ts';
import { formatAstronomicalYear, sortTimelineEvents } from '../../src/domain/timeline/timelineUtils.ts';
import { UserBackupBundleSchema } from '../../src/domain/schemas/user.ts';

describe('Vietnamese Search Engine', () => {
  const index = new KnowledgeSearchIndex([
    {
      id: 'les-01-01',
      kind: 'lesson',
      title: 'Hố đen thực sự là gì?',
      titleNorm: stripVietnameseDiacritics('Hố đen thực sự là gì?'),
      domainId: 'dom-01',
      route: '/lesson/les-01-01',
      snippet: 'Vùng không thời gian có trường hấp dẫn cực mạnh.',
      keywords: 'ho den black hole su kien chan troi event horizon hap dan',
    },
    {
      id: 'les-02-02',
      kind: 'lesson',
      title: 'Tại sao thời gian có thể trôi chậm lại?',
      titleNorm: stripVietnameseDiacritics('Tại sao thời gian có thể trôi chậm lại?'),
      domainId: 'dom-02',
      route: '/lesson/les-02-02',
      snippet: 'Sự giãn nở thời gian trong thuyết tương đối hẹp và rộng.',
      keywords: 'gian no thoi gian time dilation thuyet tuong doi einstein',
    },
  ]);

  it('finds unaccented Vietnamese and English aliases', () => {
    expect(index.search('ho den')[0]?.doc.id).toBe('les-01-01');
    expect(index.search('black hole')[0]?.doc.id).toBe('les-01-01');
    expect(index.search('time dilation')[0]?.doc.id).toBe('les-02-02');
    expect(index.search('giãn nở thời gian')[0]?.doc.id).toBe('les-02-02');
  });

  it('tolerates simple 1-char typo on terms >= 4 chars', () => {
    expect(index.search('einsten').length).toBeGreaterThan(0);
  });
});

describe('Knowledge Graph', () => {
  const concepts = [
    { id: 'c1', title: 'Lượng tử', domainId: 'dom-02', branchId: 'br-02-01', summary: 'Cơ học lượng tử', aliases: [] },
    { id: 'c2', title: 'Bán dẫn', domainId: 'dom-03', branchId: 'br-03-01', summary: 'Vật liệu bán dẫn', aliases: [] },
    { id: 'c3', title: 'Transistor', domainId: 'dom-22', branchId: 'br-22-01', summary: 'Linh kiện chuyển mạch', aliases: [] },
  ];
  const edges = [
    { id: 'e1', source: 'c1', target: 'c2', relation: 'explains' as const, description: 'Giải thích vùng năng lượng', evidenceBacked: true },
    { id: 'e2', source: 'c2', target: 'c3', relation: 'applies_to' as const, description: 'Tạo nên transistor', evidenceBacked: true },
    { id: 'e3', source: 'c1', target: 'c3', relation: 'prerequisite' as const, description: 'Kiến thức nền', evidenceBacked: true },
  ];

  it('detects acyclic prerequisite graphs and rejects cycles', () => {
    expect(validatePrerequisiteDag(edges)).toBeNull();
    const cyclic = [
      ...edges,
      { id: 'e4', source: 'c3', target: 'c1', relation: 'prerequisite' as const, description: 'Vòng lặp', evidenceBacked: true },
    ];
    expect(validatePrerequisiteDag(cyclic)).not.toBeNull();
  });

  it('finds shortest conceptual path', () => {
    const path = findConceptualPath('c1', 'c3', concepts, edges);
    expect(path.map((s) => s.node.id)).toEqual(['c1', 'c3']);
  });
});

describe('Discovery Recommendation Engine', () => {
  const lessons: LessonSummary[] = [
    {
      id: 'l1', slug: 'l1', title: 'Bài 1', domainId: 'dom-01', branchId: 'br-01-01', difficulty: 'discovery',
      readingMinutesQuick: 1, readingMinutesExplore: 4, readingMinutesDeep: 10, heroAssetId: 'a1', tags: ['vũ trụ'], aliases: [], isDeepDive: false, epistemicStatus: 'established', videoCount: 0, quickSummary: 'Tóm tắt bài 1',
    },
    {
      id: 'l2', slug: 'l2', title: 'Bài 2', domainId: 'dom-08', branchId: 'br-08-01', difficulty: 'discovery',
      readingMinutesQuick: 1, readingMinutesExplore: 5, readingMinutesDeep: 10, heroAssetId: 'a2', tags: ['tâm lý'], aliases: [], isDeepDive: false, epistemicStatus: 'established', videoCount: 0, quickSummary: 'Tóm tắt bài 2',
    },
    {
      id: 'l3', slug: 'l3', title: 'Bài 3', domainId: 'dom-12', branchId: 'br-12-01', difficulty: 'discovery',
      readingMinutesQuick: 1, readingMinutesExplore: 5, readingMinutesDeep: 10, heroAssetId: 'a3', tags: ['lịch sử'], aliases: [], isDeepDive: false, epistemicStatus: 'established', videoCount: 0, quickSummary: 'Tóm tắt bài 3',
    },
  ];
  const domains = [
    { id: 'dom-01', slug: 'a', order: 1, title: 'Vũ trụ', summary: 'Tóm tắt lĩnh vực vũ trụ', accentHue: '#1D4ED8', iconName: 'Orbit' },
    { id: 'dom-08', slug: 'b', order: 8, title: 'Tâm lý', summary: 'Tóm tắt lĩnh vực tâm lý', accentHue: '#6D28D9', iconName: 'Users' },
    { id: 'dom-12', slug: 'c', order: 12, title: 'Lịch sử', summary: 'Tóm tắt lĩnh vực lịch sử', accentHue: '#B45309', iconName: 'Landmark' },
  ];

  it('builds finite diverse session with explanations and respects muted items', () => {
    const session = buildDailyDiscoverySession({
      lessons,
      domains,
      progress: [],
      preferences: {
        theme: 'light', fontSize: 'md', srsEnabled: true, dailyMinutes: 15,
        preferredDomainIds: [], mutedTopicIds: ['l3'], boostedTopicIds: [], updatedAt: '2026-12-04T00:00:00Z',
      },
      dueReviewCount: 2,
      dateKey: '2026-12-04',
    });
    expect(session.items.map((i) => i.lesson.id)).not.toContain('l3');
    expect(session.items.every((i) => i.reasonText.length > 5)).toBe(true);
    expect(pickRandomDiscovery(lessons, ['l1'], ['l3'], 'seed1')?.id).toBe('l2');
  });
});

describe('Quiz Scoring, SRS, Timeline, Backup and Sync Merge', () => {
  it('grades quiz answers and progresses SRS intervals', () => {
    const ok = gradeQuizAnswer(
      {
        id: 'q1', domainId: 'dom-02', lessonId: 'l1', conceptId: 'c1', format: 'fill_blank', difficulty: 'discovery',
        skillTested: 'mechanism', prompt: 'Tên tán xạ?', acceptedAnswers: ['Rayleigh', 'tán xạ Rayleigh'], correctAnswer: 'Rayleigh',
        explanation: 'Do tán xạ Rayleigh.', distractorRationales: {}, sourceId: 'src-1',
      },
      '  rayleigh ',
    );
    expect(ok).toBe(true);
    const card1 = updateSrsCard(undefined, { questionId: 'q1', lessonId: 'l1', conceptId: 'c1', isCorrect: true, nowIso: '2026-12-01T00:00:00.000Z' });
    expect(card1.intervalDays).toBe(1);
    const card2 = updateSrsCard(card1, { questionId: 'q1', lessonId: 'l1', conceptId: 'c1', isCorrect: true, nowIso: '2026-12-02T00:00:00.000Z' });
    expect(card2.intervalDays).toBe(6);
    expect(getDueSrsCards([card2], '2026-12-20T00:00:00.000Z')).toHaveLength(1);
    expect(computeMasteryStage({ readCompleted: true, quizAttempts: [{ isCorrect: true, skillTested: 'application', daysSinceFirstSeen: 4 }] })).toBe('applied');
  });

  it('parses and sorts cosmological and historical timeline dates', () => {
    expect(formatAstronomicalYear(-13_800_000_000)).toContain('tỷ năm trước');
    expect(formatAstronomicalYear(-2560)).toBe('2560 TCN');
    const sorted = sortTimelineEvents([
      { id: 'e2', title: 'Modern', yearNumeric: 1969, displayDate: '1969', precision: 'exact_year', location: 'US', context: 'c', summary: 's', impact: 'i', sourceId: 's' },
      { id: 'e1', title: 'Ancient', yearNumeric: -2500, displayDate: '2500 TCN', precision: 'approximate', location: 'EG', context: 'c', summary: 's', impact: 'i', sourceId: 's' },
    ]);
    expect(sorted[0]?.id).toBe('e1');
  });

  it('resolves sync conflicts deterministically via LWW and validates backup bundle', () => {
    const merged = mergeSyncRecords(
      [{ itemKey: 'k1', itemType: 'note', payloadJson: '{"text":"old"}', updatedAt: '2026-12-01T00:00:00Z', deleted: false }],
      [{ itemKey: 'k1', itemType: 'note', payloadJson: '{"text":"new"}', updatedAt: '2026-12-02T00:00:00Z', deleted: false }],
    );
    expect(merged[0]?.payloadJson).toBe('{"text":"new"}');

    const valid = UserBackupBundleSchema.safeParse({
      backupVersion: '1.0.0',
      exportedAt: '2026-12-04T00:00:00Z',
      preferences: { theme: 'dark', fontSize: 'lg', srsEnabled: true, dailyMinutes: 15, preferredDomainIds: [], mutedTopicIds: [], boostedTopicIds: [], updatedAt: '2026-12-04T00:00:00Z' },
      progress: [], srsCards: [], notes: [], collections: [], bookmarks: [], watchLaterVideoIds: [], watchedVideoIds: [],
    });
    expect(valid.success).toBe(true);
  });

  it('preserves both concurrent note edits across devices instead of losing older offline text', () => {
    const deviceALocal = [
      {
        itemKey: 'note:note-1',
        itemType: 'note' as const,
        payloadJson: JSON.stringify({
          id: 'note-1',
          lessonId: 'les-01-01',
          noteText: 'Ghi chú từ máy tính ngoại tuyến',
          createdAt: '2026-12-05T09:55:00.000Z',
          updatedAt: '2026-12-05T10:00:00.000Z',
        }),
        updatedAt: '2026-12-05T10:00:00.000Z',
        deleted: false,
      },
    ];
    const deviceBRemote = [
      {
        itemKey: 'note:note-1',
        itemType: 'note' as const,
        payloadJson: JSON.stringify({
          id: 'note-1',
          lessonId: 'les-01-01',
          noteText: 'Ghi chú từ điện thoại',
          createdAt: '2026-12-05T09:55:00.000Z',
          updatedAt: '2026-12-05T10:05:00.000Z',
        }),
        updatedAt: '2026-12-05T10:05:00.000Z',
        deleted: false,
      },
    ];
    const merged = mergeSyncRecords(deviceALocal, deviceBRemote);
    expect(merged).toHaveLength(1);
    const mergedPayload = JSON.parse(merged[0]!.payloadJson) as { noteText: string; updatedAt: string };
    expect(mergedPayload.noteText).toContain('Ghi chú từ điện thoại');
    expect(mergedPayload.noteText).toContain('[Bản ghi thiết bị khác]: Ghi chú từ máy tính ngoại tuyến');
    expect(Date.parse(merged[0]!.updatedAt)).toBeGreaterThan(Date.parse('2026-12-05T10:05:00.000Z'));
    expect(mergedPayload.updatedAt).toBe(merged[0]!.updatedAt);

    // Second sync when remote already carries merged text stays idempotent
    const secondMerge = mergeSyncRecords(merged, merged);
    const secondPayload = JSON.parse(secondMerge[0]!.payloadJson) as { noteText: string };
    expect(secondPayload.noteText).toBe(mergedPayload.noteText);
  });
});
