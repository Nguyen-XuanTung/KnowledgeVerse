import { stripVietnameseDiacritics, tokenizeNormalized } from '../../domain/search/searchEngine.ts';

export interface TextRun {
  text: string;
  hit: boolean;
}

/**
 * Splits text around the words a reader searched for, ignoring case and Vietnamese accents.
 * The whole phrase wins; otherwise only complete words match, so "ho den" never lights up "hoa".
 */
export function highlightRuns(text: string, query: string): TextRun[] {
  const chars = [...text.normalize('NFC')];
  const words = tokenizeNormalized(query);
  if (words.length === 0) return [{ text: chars.join(''), hit: false }];

  // One plain character per original character keeps positions aligned.
  const plain = chars.map((char) => stripVietnameseDiacritics(char)[0] ?? ' ').join('');
  const phrase = findWords(plain, words.join(' '));
  const hits = phrase.length > 0 ? phrase : [...new Set(words)].flatMap((word) => findWords(plain, word));
  const marked = new Array<boolean>(chars.length).fill(false);
  for (const [start, end] of hits) marked.fill(true, start, end);

  const runs: TextRun[] = [];
  chars.forEach((char, index) => {
    const hit = marked[index]!;
    const last = runs.at(-1);
    if (last?.hit === hit) last.text += char;
    else runs.push({ text: char, hit });
  });
  return runs;
}

function findWords(plain: string, needle: string): Array<[number, number]> {
  const isWord = (char?: string) => char !== undefined && /[a-z0-9]/.test(char);
  const found: Array<[number, number]> = [];
  for (let at = plain.indexOf(needle); at !== -1; at = plain.indexOf(needle, at + 1)) {
    const end = at + needle.length;
    if (!isWord(plain[at - 1]) && !isWord(plain[end])) found.push([at, end]);
  }
  return found;
}
