import { describe, expect, it } from 'vitest';
import {
  computeCrowdJumpRecoil,
  computeLorentzGamma,
  evaluateWhatIfPreset,
} from '../../src/domain/calculations/whatIfCalculators.ts';
import { pickRandomContent, type UniversalDiscoveryItem } from '../../src/domain/recommendation/discoveryEngine.ts';
import type { LessonProgress, UserPreferences } from '../../src/domain/schemas/user.ts';
import { KnowledgeSearchIndex, type SearchDocument } from '../../src/domain/search/searchEngine.ts';
import { runSimulation } from '../../src/simulations/catalog.ts';

const BASE_PREFS: UserPreferences = {
  theme: 'light',
  fontSize: 'md',
  srsEnabled: false,
  dailyMinutes: 15,
  preferredDomainIds: ['dom-02'],
  mutedTopicIds: ['wi-muted'],
  boostedTopicIds: [],
  updatedAt: '2026-12-05T08:00:00.000Z',
};

describe('What If? Calculators, Scientific Regression & Random Discovery', () => {
  it('fixes Bug 1: crowd_jump_com compares accurately to ~14x proton diameter and ~1/2200 Bohr radius', () => {
    const r = computeCrowdJumpRecoil(8, 60, 0.3);
    expect(r.crowdMassKg).toBe(4.8e11);
    expect(r.recoilM).toBeCloseTo(2.41125e-14, 16);
    expect(r.protonDiameterRatio).toBeCloseTo(14.184, 2);
    expect(r.bohrRadiusInvRatio).toBeCloseTo(2194.6, 0);
    expect(r.hydrogenDiameterInvRatio).toBeCloseTo(4389.2, 0);

    const calc = evaluateWhatIfPreset('crowd_jump_com', { populationB: 8, massKg: 60, heightM: 0.3 });
    expect(calc.formattedResult).toContain('2.4 x 10^(-14) m');
    expect(calc.formattedResult).toContain('14 lần đường kính proton');
    expect(calc.interpretation).toContain('14 lần đường kính proton');
    expect(calc.interpretation).toContain('bán kính Bohr nguyên tử hydro');
    expect(calc.interpretation).toContain('rải khắp bề mặt cầu Trái Đất');
    expect(calc.rangeNote).toContain('Kịch bản độ nhạy minh họa');

    // Simulation sim-wi-01 reflects the same distinction cleanly
    const sim1D = runSimulation('sim-wi-01', { populationB: 8, massKg: 60, jumpHeightM: 0.3, globalDistribution: 0 });
    expect(sim1D.interpretation).toContain('14 lần đường kính proton');
    const simGlobal = runSimulation('sim-wi-01', { populationB: 8, massKg: 60, jumpHeightM: 0.3, globalDistribution: 1 });
    expect(simGlobal.interpretation).toContain('triệt tiêu gần như hoàn toàn');
  });

  it('fixes Bug 2: relativistic_gamma computes exact analytical values without silent clamping and rejects invalid beta', () => {
    expect(computeLorentzGamma(0)).toBe(1);
    expect(computeLorentzGamma(0.6)).toBeCloseTo(1.25, 6);
    expect(computeLorentzGamma(0.8)).toBeCloseTo(1.6666667, 4);
    expect(computeLorentzGamma(0.99)).toBeCloseTo(7.088812, 4);
    expect(computeLorentzGamma(0.9999)).toBeCloseTo(70.712446, 3);
    expect(computeLorentzGamma(0.99999)).toBeCloseTo(223.60736, 3);
    expect(computeLorentzGamma(-0.05)).toBeNull();
    expect(computeLorentzGamma(1)).toBeNull();
    expect(computeLorentzGamma(1.2)).toBeNull();

    const gZero = evaluateWhatIfPreset('relativistic_gamma', { beta: 0, properHours: 1 });
    expect(gZero.formattedResult).toContain('beta = v/c = 0');
    expect(gZero.formattedResult).toContain('gamma = 1');

    const gExtreme = evaluateWhatIfPreset('relativistic_gamma', { beta: 0.99999, properHours: 1 });
    expect(gExtreme.formattedResult).toContain('beta = v/c = 0.99999');
    expect(gExtreme.formattedResult).toContain('223.607');

    const gInvalid = evaluateWhatIfPreset('relativistic_gamma', { beta: 1.0, properHours: 1 });
    expect(gInvalid.formattedResult).toContain('ngoài miền hợp lệ');

    // sim-wi-04 honors exact beta and flags out-of-range values transparently
    const simOk = runSimulation('sim-wi-04', { beta: 0.99999 });
    expect(simOk.readouts.find((r) => r.label.includes('Lorentz'))?.value).toBe('223.607');
    const simBad = runSimulation('sim-wi-04', { beta: 1.0 });
    expect(simBad.readouts.find((r) => r.label.includes('Lorentz'))?.value).toBe('Ngoài miền [0, 1)');
  });

  it('fixes Bug 3: all 8 presets react dynamically across result and interpretation without arbitrary percentages', () => {
    const pairs: Array<[string, Record<string, number>, Record<string, number>]> = [
      ['crowd_jump_com', { populationB: 4, massKg: 60, heightM: 0.3 }, { populationB: 10, massKg: 70, heightM: 0.5 }],
      ['square_cube_scaling', { scaleFactor: 0.5 }, { scaleFactor: 5.88 }],
      ['fermi_water_daily', { populationB: 4, litersPerDay: 2 }, { populationB: 9, litersPerDay: 3 }],
      ['fermi_world_book', { writersB: 2, wordsPerLine: 12, linesPerPage: 38, pagesPerVolume: 400 }, { writersB: 8, wordsPerLine: 12, linesPerPage: 38, pagesPerVolume: 250 }],
      ['tree_capillary_height', { leafWaterPotentialMpa: -0.6, safetyFraction: 0.8 }, { leafWaterPotentialMpa: -2.2, safetyFraction: 0.8 }],
      ['orbital_period_mass', { semiMajorAu: 0.5, starMassSolar: 1.5 }, { semiMajorAu: 2.0, starMassSolar: 0.7 }],
      ['relativistic_gamma', { beta: 0, properHours: 1 }, { beta: 0.99, properHours: 2 }],
      ['earth_rotation_centrifugal', { dayHours: 24 }, { dayHours: 2 }],
    ];
    for (const [preset, low, high] of pairs) {
      const rLow = evaluateWhatIfPreset(preset, low);
      const rHigh = evaluateWhatIfPreset(preset, high);
      expect(rLow.formattedResult).not.toBe(rHigh.formattedResult);
      expect(rLow.interpretation).not.toBe(rHigh.interpretation);
      expect(rLow.rangeNote).not.toMatch(/tin cậy|\+\/-\s*\d+%\s*sai số/i);
    }
  });

  it('retrieves What If articles with unaccented Vietnamese queries and filters by readingStatus', () => {
    const docs: SearchDocument[] = [
      {
        id: 'wi-01-001',
        kind: 'what_if',
        title: 'Nếu toàn bộ nhân loại cùng nhảy một lúc thì sao?',
        titleNorm: 'neu toan bo nhan loai cung nhay mot luc thi sao',
        domainId: 'dom-10',
        groupId: 'wig-01',
        route: '/what-if/neu-toan-nhan-loai-cung-nhay-mot-luc',
        snippet: 'Trái Đất chỉ dịch khoảng 14 lần đường kính proton, nhỏ hơn bán kính Bohr nguyên tử hydro 2.200 lần.',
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
    ];

    const index = new KnowledgeSearchIndex(docs);
    const statusMap: Record<string, 'unread' | 'in_progress' | 'read'> = {
      'wi-01-001': 'read',
      'wi-01-002': 'unread',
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
  });
});
