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

  it('returns nothing for a word no document contains', () => {
    const index = new KnowledgeSearchIndex([doc('a', 'Trí tuệ nhân tạo làm được gì', 'machine learning'), doc('b', 'Hố đen')]);
    expect(index.search('zzkhongcobainao')).toEqual([]);
  });
});
