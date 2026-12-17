import { describe, expect, it } from 'vitest';
import { buildSpeechChunks, sanitizeForSpeech, splitIntoSpokenSentences } from '../../src/domain/audio/speechText.ts';
import { inferContentType } from '../../src/domain/reading/readingStateEngine.ts';
import { pickSurpriseStory } from '../../src/domain/recommendation/discoveryEngine.ts';
import { AnthologyV2Schema, StoryV2Schema, UserBackupBundleSchema, type StoryV2 } from '../../src/domain/schemas/index.ts';
import { KnowledgeSearchIndex } from '../../src/domain/search/searchEngine.ts';
import { DEFAULT_PREFERENCES, mergeBackupData } from '../../src/infrastructure/db.ts';

function createSampleStory(overrides: Partial<StoryV2> = {}): StoryV2 {
  return {
    schemaVersion: '2.0.0',
    id: 'st-001',
    slug: 'vanh-dai-sao-tho',
    title: 'Nếu Trái Đất có vành đai đá băng như Sao Thổ?',
    dek: 'Bầu trời đêm sẽ rực sáng dải vòm vắt ngang qua đường chân trời, còn mùa đông ở vĩ độ trung bình sẽ thay đổi hoàn toàn.',
    categoryId: 'neu-nhu',
    topics: ['thiên văn', 'vật lý'],
    searchTags: ['vành đai sao thổ', 'trái đất', 'giới hạn roche'],
    format: 'story',
    readingMinutes: 4,
    wordCount: 150,
    blocks: [
      { id: 'b1', type: 'paragraph', text: 'Hãy thử ngước nhìn lên bầu trời lúc hoàng hôn khi mặt trời vừa lặn sau dãy nhà.' },
      { id: 'b2', type: 'subheading', text: 'Bóng râm khổng lồ trên mặt đất' },
      { id: 'b3', type: 'paragraph', text: 'Ở vĩ độ thấp quanh xích đạo, dải vành đai hiện ra như một đường cắt sắc mảnh. Với công thức $F = ma$, lực hấp dẫn giữ từng hạt băng trên quỹ đạo.' },
      { id: 'b4', type: 'callout', title: 'Độ lớn thực tế', text: 'Bán kính giới hạn Roche vào khoảng **18.000 km** tính từ tâm Trái Đất.' },
      { id: 'b5', type: 'deeper_note', title: 'Giải thích vật lý', text: 'Lực thủy triều xé rách vệ tinh lớn trước khi nó kết tụ lại thành mặt trăng mới.', formulaLatex: 'd \\approx 2.44 R (\\rho_M / \\rho_m)^{1/3}' },
    ],
    whatIfAssumptions: {
      changed: ['Bổ sung hệ thống vành đai hạt băng quanh xích đạo Trái Đất trong phạm vi giới hạn Roche.'],
      unchanged: ['Định luật vạn vật hấp dẫn Newton và độ nghiêng trục 23,4 độ.'],
      limits: 'Mô hình bỏ qua tương tác lâu dài của gió Mặt Trời thổi bay các hạt bụi mịn.',
    },
    sources: [
      {
        title: 'Saturn Rings Architecture & Roche Limit',
        organization: 'NASA Solar System Exploration',
        year: '2025',
        url: 'https://science.nasa.gov/saturn/rings/',
        claimNote: 'Cơ chế giới hạn Roche giữ vành đai bền vững trước khi kết tụ.',
        sourceType: 'agency',
      },
    ],
    relatedStoryIds: [],
    anthologyIds: ['ant-01'],
    verificationStatus: 'verified',
    editorialStatus: 'published',
    review: {
      accuracyAndFactCheck: 23,
      clarityAndAccessibility: 18,
      topicAppeal: 14,
      storytellingQuality: 14,
      naturalVietnamese: 9,
      originality: 9,
      presentation: 5,
      totalScore: 92,
      evidenceNotes: 'Đối chiếu số liệu quỹ đạo và giới hạn Roche từ NASA.',
      factCheckNotes: 'Kiểm chứng độc lập cân bằng lực thủy triều trên Sao Thổ.',
      checkedDate: '2026-12-07',
      reviewerRole: 'Tổng biên tập KnowledgeVerse 2.0',
    },
    updatedAt: '2026-12-07',
    version: '2.0.0',
    ...overrides,
  };
}

describe('KnowledgeVerse 2.0 Domain & Backup Integration', () => {
  it('validates StoryV2, AnthologyV2, and infers story/anthology content types', () => {
    const story = createSampleStory();
    expect(StoryV2Schema.parse(story).id).toBe('st-001');
    expect(inferContentType('st-001')).toBe('story');
    expect(inferContentType('ant-01')).toBe('anthology');

    const ant = AnthologyV2Schema.parse({
      id: 'ant-01',
      slug: 'nhung-gia-thiet-ky-thu',
      title: 'Nếu quy luật hơi lệch đi một chút',
      subtitle: 'Tập hợp những câu chuyện tưởng tượng nghiêm túc về Trái Đất và đời sống thường ngày.',
      editorialIntro: 'Những tình huống giả tưởng được phân tích nghiêm túc bằng số liệu vật lý và sinh học thực tế.',
      storyIds: ['st-001', 'st-002', 'st-003', 'st-004', 'st-005'],
      estimatedMinutes: 20,
      accentTone: '#0F4C5C',
      updatedAt: '2026-12-07',
    });
    expect(ant.storyIds).toHaveLength(5);
  });

  it('builds clean speech synthesis chunks from story blocks', () => {
    const clean = sanitizeForSpeech('Giá trị **lực** tính bằng $F = ma$ và [liên kết](https://example.com).');
    expect(clean).toBe('Giá trị lực tính bằng F = ma và liên kết.');
    expect(clean.includes('**')).toBe(false);

    const parts = splitIntoSpokenSentences('Câu một ngắn gọn. Câu hai dài hơn một chút để kiểm tra tách đoạn hợp lý.', 30);
    expect(parts.length).toBeGreaterThanOrEqual(2);

    const chunks = buildSpeechChunks(createSampleStory());
    expect(chunks.length).toBeGreaterThanOrEqual(5);
    expect(chunks[0]?.kind).toBe('title');
    expect(chunks[1]?.kind).toBe('dek');
    expect(chunks.every((c) => !c.text.includes('**') && c.estimatedSeconds >= 2)).toBe(true);
  });

  it('picks diverse surprise stories across categories and formats', () => {
    const pool = [
      { id: 'st-1', slug: 'a', title: 'A', dek: 'A', categoryId: 'neu-nhu', format: 'story' as const, readingMinutes: 4 },
      { id: 'st-2', slug: 'b', title: 'B', dek: 'B', categoryId: 'tai-sao-lai-the', format: 'quick_read' as const, readingMinutes: 2 },
      { id: 'st-3', slug: 'c', title: 'C', dek: 'C', categoryId: 'nghich-ly', format: 'deep_explore' as const, readingMinutes: 7 },
    ];
    const picked = pickSurpriseStory({
      stories: pool,
      recentStoryIds: ['st-1'],
      readStoryIds: new Set(['st-3']),
      seed: '2026-12-07:0',
    });
    expect(picked.story?.id).toBe('st-2');
    expect(picked.exhaustedFilter).toBe(false);

    const quickOnly = pickSurpriseStory({
      stories: pool,
      recentStoryIds: [],
      readStoryIds: new Set(),
      format: 'quick_read',
      seed: '2026-12-07:1',
    });
    expect(quickOnly.story?.id).toBe('st-2');
  });

  it('prioritizes v2 stories over v1 items in search results while preserving filter support', () => {
    const idx = new KnowledgeSearchIndex([
      {
        id: 'les-01',
        kind: 'lesson',
        title: 'Khái niệm vành đai Sao Thổ',
        titleNorm: 'khai niem vanh dai sao tho',
        domainId: 'dom-01',
        route: '/lesson/les-01',
        snippet: 'Định nghĩa vành đai Sao Thổ trong thiên văn học.',
        keywords: 'vanh dai sao tho thien van',
      },
      {
        id: 'st-001',
        kind: 'story',
        title: 'Nếu Trái Đất mang vành đai Sao Thổ thì sao?',
        titleNorm: 'neu trai dat mang vanh dai sao tho thi sao',
        domainId: '',
        categoryId: 'neu-nhu',
        route: '/story/vanh-dai-sao-tho',
        snippet: 'Bầu trời đêm và bóng râm trên Trái Đất khi có vành đai.',
        keywords: 'vanh dai sao tho thien van',
      },
    ]);

    const res = idx.search('vanh dai sao tho');
    expect(res[0]?.doc.kind).toBe('story');

    const v1Only = idx.search('vanh dai sao tho', { kind: 'lesson' });
    expect(v1Only).toHaveLength(1);
    expect(v1Only[0]?.doc.id).toBe('les-01');
  });

  it('merges audioStates and supports paper theme cleanly in backup bundle', () => {
    const current = {
      preferences: { ...DEFAULT_PREFERENCES, theme: 'paper' as const, updatedAt: '2026-12-07T10:00:00Z' },
      progress: [],
      srsCards: [],
      notes: [],
      collections: [],
      bookmarks: [],
      videoStates: [],
      quizAttempts: [],
      audioStates: [
        { storyId: 'st-001', chunkIndex: 3, totalChunks: 12, rate: 1.0, updatedAt: '2026-12-07T09:00:00Z' },
      ],
    };

    const incoming = UserBackupBundleSchema.parse({
      backupVersion: '1.1.0',
      exportedAt: '2026-12-07T12:00:00Z',
      preferences: { ...DEFAULT_PREFERENCES, theme: 'paper', updatedAt: '2026-12-07T12:00:00Z' },
      progress: [],
      srsCards: [],
      notes: [],
      collections: [],
      bookmarks: [],
      watchLaterVideoIds: [],
      watchedVideoIds: [],
      quizAttempts: [],
      audioStates: [
        { storyId: 'st-001', chunkIndex: 8, totalChunks: 12, rate: 1.15, updatedAt: '2026-12-07T11:30:00Z' },
        { storyId: 'st-002', chunkIndex: 2, totalChunks: 9, rate: 1.0, updatedAt: '2026-12-07T11:00:00Z' },
      ],
    });

    const merged = mergeBackupData(current, incoming);
    expect(merged.preferences.theme).toBe('paper');
    expect(merged.audioStates).toHaveLength(2);
    expect(merged.audioStates.find((a) => a.storyId === 'st-001')?.chunkIndex).toBe(8);
  });

  it('supports KnowledgeVerse 3.0 edition fields, video blocks in audio text, and chapter transitions', () => {
    const v3Story = createSampleStory({
      id: 'st-999',
      slug: 'bai-mau-v3',
      edition: '3.0',
      storytellingMode: 'journey',
      heroAssetId: 'v3-mariana-bathymetry',
      heroCaptionVi: 'Ảnh minh họa đầu bài mẫu 3.0.',
      blocks: [
        { id: 'b1', type: 'paragraph', text: 'Mở đầu bài kể chuyện trực quan.' },
        { id: 'b2', type: 'figure', assetId: 'v3-diag-mariana-zones', captionVi: 'Sơ đồ độ sâu.' },
        { id: 'b3', type: 'video', videoId: 'Y2tm40uMhDI', captionVi: 'Video tư liệu đại dương sâu.', highlightMoments: [{ time: '0:40', label: 'Tắt ánh sáng' }] },
      ],
    });
    const parsedStory = StoryV2Schema.parse(v3Story);
    expect(parsedStory.edition).toBe('3.0');
    expect(parsedStory.storytellingMode).toBe('journey');

    const speechChunks = buildSpeechChunks(parsedStory);
    expect(speechChunks.some((c) => c.text.includes('Y2tm40uMhDI'))).toBe(false);
    expect(speechChunks.some((c) => c.text.includes('Mở đầu bài kể chuyện trực quan'))).toBe(true);

    const v3Anthology = AnthologyV2Schema.parse({
      id: 'ant-99',
      slug: 'tuyen-tap-mau-v3',
      title: 'Tuyển tập sách nhỏ mẫu 3.0',
      subtitle: 'Hành trình nối mạch từng chương.',
      editorialIntro: 'Giới thiệu tuyển tập sách mẫu.',
      storyIds: ['st-106', 'st-107', 'st-110', 'st-109', 'st-108'],
      chapterTransitions: {
        'st-106': 'Chuyển tiếp sang chương hai về khí hậu cổ đại.',
      },
      estimatedMinutes: 22,
      heroAssetId: 'v3-hubble-udf',
      accentTone: '#0F4C5C',
      updatedAt: '2026-12-11',
      edition: '3.0',
    });
    expect(v3Anthology.edition).toBe('3.0');
    expect(v3Anthology.chapterTransitions?.['st-106']).toContain('chương hai');
  });
});
