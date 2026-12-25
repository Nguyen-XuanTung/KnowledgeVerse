import { describe, expect, it } from 'vitest';
import { expandQueryWithSynonyms, KnowledgeSearchIndex, stripVietnameseDiacritics, type SearchDocument } from '../../src/domain/search/searchEngine.ts';

const doc = (id: string, title: string, keywords = ''): SearchDocument => ({
  id, kind: 'story', title, titleNorm: stripVietnameseDiacritics(title), domainId: 'd', route: `/story/${id}`, snippet: '', keywords,
});

describe('search synonyms', () => {
  it('does not find "ai" inside other Vietnamese words', () => {
    for (const query of ['trái đất', 'bài hát', 'zzkhongcobainao']) {
      expect(expandQueryWithSynonyms(query)).not.toContain('machine');
    }
    expect(expandQueryWithSynonyms('AI có hiểu không')).toContain('machine');
  });

  it('still links whole phrases, including plurals and mixed case', () => {
    expect(expandQueryWithSynonyms('Black holes')).toContain('ho');
    expect(expandQueryWithSynonyms('hố đen')).toContain('black');
    expect(expandQueryWithSynonyms('ADN là gì?')).toContain('dna');
  });

  it('finds a Vietnamese place or species by its other names, with or without diacritics', () => {
    const index = new KnowledgeSearchIndex([
      doc('turtle', 'Con rùa của hồ Hoàn Kiếm'), doc('saola', 'Cặp sừng trên vách nhà thợ săn', 'sao la vu quang'),
      doc('quan-ho', 'Hát đối đáp giữa hai làng', 'bac ninh'), doc('other', 'Vì sao nắp cống tròn'),
    ]);
    expect(index.search('Hồ Gươm')[0]?.doc.id).toBe('turtle');
    expect(index.search('ho guom')[0]?.doc.id).toBe('turtle');
    expect(index.search('saola')[0]?.doc.id).toBe('saola');
    expect(index.search('Pseudoryx')[0]?.doc.id).toBe('saola');
    expect(index.search('Kinh Bắc')[0]?.doc.id).toBe('quan-ho');
  });

  it('returns nothing for a word no document contains', () => {
    const index = new KnowledgeSearchIndex([doc('a', 'Trí tuệ nhân tạo làm được gì', 'machine learning'), doc('b', 'Hố đen')]);
    expect(index.search('zzkhongcobainao')).toEqual([]);
  });
});
