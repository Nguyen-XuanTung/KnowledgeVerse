import { describe, expect, it } from 'vitest';
import { highlightRuns } from '../../src/ui/utils/highlight.ts';

const hits = (text: string, query: string) => highlightRuns(text, query).filter((run) => run.hit).map((run) => run.text);

describe('search highlighting', () => {
  it('marks accented words found by an unaccented query', () => {
    expect(hits('Nếu rơi về phía hố đen, chuyện gì xảy ra?', 'ho den')).toEqual(['hố đen']);
    expect(hits('Đường hầm dưới đáy biển', 'duong ham')).toEqual(['Đường hầm']);
  });

  it('never marks part of a longer word', () => {
    expect(hits('Hoa hồng nở trong hội chợ', 'ho')).toEqual([]);
  });

  it('falls back to separate words when the phrase is absent', () => {
    expect(hits('Đen như một cái hố', 'ho den')).toEqual(['Đen', 'hố']);
  });

  it('returns the text unchanged, whatever it contains', () => {
    for (const text of ['<b>Ký tự</b> & 10² 🐙 M87*', 'Tách ra', '']) {
      expect(highlightRuns(text, 'ky tu').map((run) => run.text).join('')).toBe(text.normalize('NFC'));
    }
    expect(highlightRuns('Nguyên vẹn', '?')).toEqual([{ text: 'Nguyên vẹn', hit: false }]);
  });
});
