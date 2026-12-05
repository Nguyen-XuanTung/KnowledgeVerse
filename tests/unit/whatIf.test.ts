import { describe, expect, it } from 'vitest';
import { evaluateWhatIfPreset } from '../../src/domain/calculations/whatIfCalculators.ts';
import { pickRandomContent, type UniversalDiscoveryItem } from '../../src/domain/recommendation/discoveryEngine.ts';
import type { LessonProgress, UserPreferences } from '../../src/domain/schemas/user.ts';
import { KnowledgeSearchIndex, type SearchDocument } from '../../src/domain/search/searchEngine.ts';

const BASE_PREFS: UserPreferences = {
  theme: 'light',
  fontSize: 'md',
  srsEnabled: true,
  dailyMinutes: 15,
  preferredDomainIds: ['dom-02'],
  mutedTopicIds: ['wi-muted'],
  boostedTopicIds: [],
  updatedAt: '2026-12-05T08:00:00.000Z',
};

describe('What If? Calculators, Search & Random Discovery', () => {
  it('computes analytical values and finite bounds for all 8 interactive What If presets', () => {
    const jump = evaluateWhatIfPreset('crowd_jump_com', { populationB: 8, massKg: 60, heightM: 0.3 });
    expect(jump.formattedResult).toContain('2.4 x 10^(-14) m');
    expect(jump.rangeNote).toContain('+/- 30%');
    expect(jump.interpretation.length).toBeGreaterThan(20);

    const gamma = evaluateWhatIfPreset('relativistic_gamma', { beta: 0.8660254, properHours: 1 });
    expect(gamma.formattedResult).toContain('gamma = 2');

    const gammaBoundary = evaluateWhatIfPreset('relativistic_gamma', { beta: 0.99999, properHours: 2 });
    expect(gammaBoundary.formattedResult).toContain('gamma = 70.7');
    expect(gammaBoundary.formattedResult).not.toContain('NaN');

    const presets = [
      evaluateWhatIfPreset('square_cube_scaling', { scaleFactor: 5.88 }),
      evaluateWhatIfPreset('fermi_water_daily', { populationB: 8.1, litersPerDay: 2.2 }),
      evaluateWhatIfPreset('fermi_world_book', { writersB: 8.1, wordsPerLine: 12, linesPerPage: 38, pagesPerVolume: 400 }),
      evaluateWhatIfPreset('tree_capillary_height', { leafWaterPotentialMpa: -1.5, safetyFraction: 0.8 }),
      evaluateWhatIfPreset('orbital_period_mass', { semiMajorAu: 1, starMassSolar: 1 }),
      evaluateWhatIfPreset('earth_rotation_centrifugal', { dayHours: 24 }),
    ];
    for (const res of presets) {
      expect(res.formattedResult.length).toBeGreaterThan(5);
      expect(res.formattedResult).not.toContain('NaN');
      expect(res.formattedResult).not.toContain('Infinity');
      expect(res.rangeNote.length).toBeGreaterThan(10);
      expect(res.interpretation.length).toBeGreaterThan(10);
    }
  });

  it('retrieves What If articles with unaccented Vietnamese queries and filters by readingStatus', () => {
    const docs: SearchDocument[] = [
      {
        id: 'wi-01-001',
        kind: 'what_if',
        title: 'Nếu toàn nhân loại cùng nhảy một lúc tại một địa điểm thì sao?',
        titleNorm: 'neu toan nhan loai cung nhay mot luc tai mot dia diem thi sao',
        domainId: 'dom-10',
        groupId: 'wig-01',
        route: '/what-if/neu-toan-nhan-loai-cung-nhay-mot-luc',
        snippet: 'Trái Đất chỉ dịch khoảng hai phần nghìn đường kính proton.',
        keywords: 'nhay cung luc khoi tam dong luong 8 ty nguoi',
      },
      {
        id: 'wi-01-002',
        kind: 'what_if',
        title: 'Nếu Mặt Trăng đột ngột biến mất thì Trái Đất sẽ ra sao?',
        titleNorm: 'neu mat trang dot ngot bien mat thi trai dat se ra sao',
        domainId: 'dom-01',
        groupId: 'wig-01',
        route: '/what-if/neu-mat-trang-dot-ngot-bien-mat',
        snippet: 'Thủy triều giảm khoảng ba phần tư và trục nghiêng Trái Đất mất ổn định dài hạn.',
        keywords: 'mat trang bien mat thuy trieu truc trai dat',
      },
      {
        id: 'wi-02-001',
        kind: 'what_if',
        title: 'Nếu con người cao 10 mét thì cơ thể cần thay đổi gì để không sụp đổ?',
        titleNorm: 'neu con nguoi cao 10 met thi co the can thay doi gi de khong sup do',
        domainId: 'dom-06',
        groupId: 'wig-02',
        route: '/what-if/neu-con-nguoi-cao-10-met',
        snippet: 'Định luật bình phương lập phương khiến khối lượng tăng nhanh hơn tiết diện xương.',
        keywords: 'cao 10 met binh phuong lap phuong square cube',
      },
    ];

    const index = new KnowledgeSearchIndex(docs);
    const statusMap: Record<string, 'unread' | 'in_progress' | 'read'> = {
      'wi-01-001': 'read',
      'wi-01-002': 'unread',
      'wi-02-001': 'unread',
    };

    const jumpRes = index.search('nhay cung luc', { kind: 'what_if' });
    expect(jumpRes[0]?.doc.id).toBe('wi-01-001');

    const unreadJumpRes = index.search('nhay cung luc', {
      kind: 'what_if',
      readingStatus: 'unread',
      readingStatusById: statusMap,
    });
    expect(unreadJumpRes).toHaveLength(0);

    const moonRes = index.search('mat trang bien mat', { readingStatus: 'unread', readingStatusById: statusMap });
    expect(moonRes[0]?.doc.id).toBe('wi-01-002');
  });

  it('picks deterministic random content respecting filters, muted topics, diversity, and pool exhaustion', () => {
    const items: UniversalDiscoveryItem[] = [
      {
        id: 'wi-01-001',
        kind: 'what_if',
        title: 'Nhảy cùng lúc',
        route: '/what-if/neu-toan-nhan-loai-cung-nhay-mot-luc',
        domainId: 'dom-02',
        readingMinutesExplore: 4,
        videoCount: 1,
        hasSimulation: true,
        summary: 'Định luật bảo toàn động lượng.',
      },
      {
        id: 'wi-03-001',
        kind: 'what_if',
        title: 'Biển bốc hơi',
        route: '/what-if/bien-boc-hoi',
        domainId: 'dom-10',
        readingMinutesExplore: 8,
        videoCount: 0,
        hasSimulation: true,
        summary: 'Chu trình nước.',
      },
      {
        id: 'les-05-01',
        kind: 'lesson',
        title: 'Tiến hóa sinh học',
        route: '/lesson/les-05-01',
        domainId: 'dom-05',
        readingMinutesExplore: 5,
        videoCount: 1,
        hasSimulation: false,
        summary: 'Chọn lọc tự nhiên.',
      },
      {
        id: 'wi-muted',
        kind: 'what_if',
        title: 'Chủ đề đã ẩn',
        route: '/what-if/muted',
        domainId: 'dom-04',
        readingMinutesExplore: 3,
        videoCount: 0,
        hasSimulation: false,
        summary: 'Không nên được chọn.',
      },
    ];

    const first = pickRandomContent({
      items,
      progress: [],
      preferences: BASE_PREFS,
      filter: 'what_if_only',
      recentSessionIds: [],
      seed: 'seed-2026-12-05',
    });
    const second = pickRandomContent({
      items,
      progress: [],
      preferences: BASE_PREFS,
      filter: 'what_if_only',
      recentSessionIds: [],
      seed: 'seed-2026-12-05',
    });
    expect(first.item?.id).toBe(second.item?.id);
    expect(first.item?.kind).toBe('what_if');
    expect(first.item?.id).not.toBe('wi-muted');

    const quick = pickRandomContent({
      items,
      progress: [],
      preferences: BASE_PREFS,
      filter: 'under_5min',
      recentSessionIds: [],
      seed: 'quick-seed',
    });
    expect(quick.item?.readingMinutesExplore).toBeLessThanOrEqual(5);

    const allRead: LessonProgress[] = ['wi-01-001', 'wi-03-001'].map((id) => ({
      lessonId: id,
      contentType: 'what_if',
      readingStatus: 'read',
      statusOrigin: 'manual',
      stage: 'read',
      lastLayer: 'explore',
      scrollRatio: 1,
      readCompleted: true,
      updatedAt: '2026-12-05T08:00:00.000Z',
    }));

    const exhausted = pickRandomContent({
      items,
      progress: allRead,
      preferences: BASE_PREFS,
      filter: 'what_if_only',
      recentSessionIds: [],
      seed: 'any',
      allowRevisitRead: false,
    });
    expect(exhausted.poolExhausted).toBe(true);
    expect(exhausted.item).toBeNull();

    const revisited = pickRandomContent({
      items,
      progress: allRead,
      preferences: BASE_PREFS,
      filter: 'what_if_only',
      recentSessionIds: ['wi-01-001'],
      seed: 'any',
      allowRevisitRead: true,
    });
    expect(revisited.poolExhausted).toBe(false);
    expect(revisited.item?.id).toBe('wi-03-001');
  });
});
