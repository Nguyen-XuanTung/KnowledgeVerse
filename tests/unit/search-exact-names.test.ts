import { describe, expect, it } from 'vitest';
import { buildExactField, KnowledgeSearchIndex, stripVietnameseDiacritics, type SearchDocument } from '../../src/domain/search/searchEngine.ts';

const story = (id: string, title: string, tags: string[], body: string): SearchDocument => ({
  id,
  kind: 'story',
  title,
  titleNorm: stripVietnameseDiacritics(title),
  domainId: '',
  route: `/story/${id}`,
  snippet: '',
  keywords: stripVietnameseDiacritics([title, ...tags, body].join(' ')),
  exact: buildExactField([title, ...tags]),
});

// The pyramid story repeats "phòng" and "nhà", which fold to the same tokens as the place name Phong Nha.
const pyramid = story(
  'pyramid',
  'Các nhà vật lý đếm hạt xuyên qua Đại Kim tự tháp',
  ['Kim tự tháp Khufu', 'muon'],
  'Phòng nhà vua, phòng hoàng hậu, nhà khảo cổ và nhà vật lý cùng đo một khoảng trống phía trên phòng nhà vua.',
);
const cave = story(
  'cave',
  'Cái hang thở ra sương',
  ['Sơn Đoòng', 'Phong Nha-Kẻ Bàng', 'Quảng Bình'],
  'Một người đi rừng trú mưa dưới vách đá ở Phong Nha.',
);
const other = story('other', 'Vì sao nắp cống tròn', ['nắp cống'], 'Nhà máy đúc nắp cống bằng gang.');
// The clock story has "đồng hồ" in its title, which folds to the same words as the village Đông Hồ.
const clock = story(
  'clock',
  'Vì sao GPS cần đồng hồ nguyên tử',
  ['đồng hồ nguyên tử', 'GPS'],
  'Đồng hồ trên vệ tinh chạy nhanh hơn đồng hồ dưới đất; đồng hồ phải được hiệu chỉnh.',
);
const prints = story(
  'prints',
  'Ánh biển trên những bức tranh gà lợn',
  ['tranh Đông Hồ', 'giấy điệp', 'Bắc Ninh'],
  'Làng tranh bên sông Đuống in tranh trên giấy điệp.',
);

describe('search by place and entity names', () => {
  const index = new KnowledgeSearchIndex([pyramid, cave, other, clock, prints]);

  it('ranks the place Phong Nha above a story that only says "phòng nhà"', () => {
    expect(index.search('Phong Nha')[0]?.doc.id).toBe('cave');
    expect(index.search('phong nha')[0]?.doc.id).toBe('cave');
    expect(index.search('Phong Nha Kẻ Bàng')[0]?.doc.id).toBe('cave');
  });

  it('still finds the words with diacritics when the reader types them', () => {
    expect(index.search('phòng nhà vua')[0]?.doc.id).toBe('pyramid');
    expect(index.search('đồng hồ')[0]?.doc.id).toBe('clock');
  });

  it('reads typed marks: Đông Hồ is the print village, not a clock', () => {
    expect(index.search('Đông Hồ')[0]?.doc.id).toBe('prints');
    expect(index.search('tranh Đông Hồ')[0]?.doc.id).toBe('prints');
  });

  it('keeps search without diacritics working for names', () => {
    expect(index.search('son doong')[0]?.doc.id).toBe('cave');
    expect(index.search('kim tu thap')[0]?.doc.id).toBe('pyramid');
  });

  it('does not match a phrase that runs across two tags', () => {
    expect(buildExactField(['Sơn Đoòng', 'Quảng Bình'])).toBe('sơn đoòng · quảng bình');
  });
});
