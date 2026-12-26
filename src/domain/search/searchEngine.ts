export type SearchEntityKind =
  | 'story'
  | 'anthology'
  | 'what_if'
  | 'lesson'
  | 'myth'
  | 'big_question'
  | 'video'
  | 'asset'
  | 'concept'
  | 'timeline'
  | 'map'
  | 'simulation';

export interface SearchDocument {
  id: string;
  kind: SearchEntityKind;
  title: string;
  titleNorm: string;
  domainId: string;
  categoryId?: string;
  groupId?: string;
  route: string;
  snippet: string;
  keywords: string;
  /** Title, dek, topics and tags with diacritics kept, from normalizeExact(). Lets "Phong Nha" outrank "phòng nhà". */
  exact?: string;
}

export interface SearchResult {
  doc: SearchDocument;
  score: number;
  matchedTerms: string[];
}

const SYNONYM_GROUPS: string[][] = [
  ['ho den', 'black hole', 'lo den', 'ky di'],
  ['gian no thoi gian', 'time dilation', 'thuyet tuong doi', 'relativity'],
  ['luong tu', 'quantum', 'co hoc luong tu'],
  ['tri tue nhan tao', 'ai', 'artificial intelligence', 'hoc may', 'machine learning'],
  ['tien te', 'money', 'lam phat', 'inflation', 'ngan hang'],
  ['dna', 'adn', 'di truyen', 'gen', 'gene'],
  ['tien hoa', 'evolution', 'chon loc tu nhien'],
  ['nao bo', 'brain', 'than kinh', 'neuron', 'giac mo', 'dream'],
  ['bau troi', 'sky', 'tan xa rayleigh', 'rayleigh scattering'],
  ['kim tu thap', 'pyramid', 'ai cap', 'egypt'],
  ['sinh nhat', 'birthday paradox', 'xac suat', 'probability'],
  ['internet', 'mang may tinh', 'tcp', 'ip', 'dns', 'http'],
  ['bien doi khi hau', 'climate change', 'hieu ung nha kinh', 'greenhouse'],
  ['viet nam', 'hoang sa', 'truong sa', 'lich su viet nam'],
  // Vietnamese places, species and foods that readers name in more than one way.
  ['ho guom', 'hoan kiem', 'rafetus'],
  ['kinh bac', 'bac ninh', 'bac giang'],
  ['sao la', 'saola', 'pseudoryx'],
  ['vooc', 'langur', 'douc'],
  ['nuoc mam', 'fish sauce'],
  ['ca phe', 'coffee', 'robusta'],
  ['champa', 'cham pa'],
  ['kien tao mang', 'plate tectonics', 'dong dat', 'nui lua'],
  ['he mat troi', 'solar system', 'hanh tinh', 'quy dao'],
  ['moi nguoi cung nhay', 'nhan loai cung nhay', 'khoi tam', 'dong luong', 'nhay mot luc'],
  ['cao 10 met', 'binh phuong lap phuong', 'square cube', 'ty le co the', 'be nhu con kien'],
  ['mat trang bien mat', 'thuy trieu', 'truc trai dat', 'nguyet thuc'],
  ['trong luc bien mat', 'gravity disappeared', 'mat trong luc', 'khong trong luc'],
  ['cay khong cao vo han', 'cay cao mot kilomet', 'mao dan', 'thoat hoi nuoc'],
  ['vu tru', 'thien van', 'ngan ha', 'sao tho', 'vanh dai'],
  ['dong vat', 'chim', 'ca voi', 'kien', 'bach tuoc'],
];

const QUERY_FILLER_PHRASES = [
  'bai chua doc ve',
  'cau hoi ky la ve',
  'cau hoi thu vi ve',
  'what if',
  'neu nhu',
  'tim hieu ve',
  'giai thich ve',
  'chuyen muc',
];

export function stripNaturalQuestionNoise(rawQuery: string): string {
  let norm = stripVietnameseDiacritics(rawQuery).trim();
  for (const filler of QUERY_FILLER_PHRASES) {
    if (norm.startsWith(filler + ' ')) {
      norm = norm.slice(filler.length).trim();
    }
  }
  return norm;
}

export function stripVietnameseDiacritics(input: string): string {
  return input
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase();
}

/** Lowercase, NFC, every run of punctuation or space becomes one space; diacritics are kept. */
export function normalizeExact(input: string): string {
  return input
    .normalize('NFC')
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim();
}

/** The `exact` field of a search document: each name normalized, kept apart so a phrase cannot run across two tags. */
export function buildExactField(parts: readonly string[]): string {
  return parts.map(normalizeExact).filter(Boolean).join(' · ');
}

/** True when the reader typed tone marks or đ, so "Đông Hồ" should not be read as "đồng hồ". */
export function hasVietnameseMarks(queryExact: string): boolean {
  return stripVietnameseDiacritics(queryExact) !== queryExact;
}

/**
 * Bonus for a query that names a story's title, place, person or tag as whole words.
 * A query without marks also matches names after folding; a query with marks must match them as typed.
 */
export function exactNameBonus(exact: string | undefined, queryExact: string, queryNorm: string): number {
  if (!exact || queryExact.length < 3) return 0;
  if (` ${exact} `.includes(` ${queryExact} `)) return 10;
  if (hasVietnameseMarks(queryExact)) return 0;
  const folded = stripVietnameseDiacritics(exact);
  return ` ${folded} `.includes(` ${queryNorm} `) ? 4 : 0;
}

export function tokenizeNormalized(input: string): string[] {
  return stripVietnameseDiacritics(input)
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((t) => t.length >= 2);
}

export function damerauLevenshtein(a: string, b: string): number {
  const m = a.length;
  const n = b.length;
  if (m === 0) return n;
  if (n === 0) return m;
  const dp: number[][] = Array.from({ length: m + 1 }, () => Array<number>(n + 1).fill(0));
  for (let i = 0; i <= m; i++) dp[i]![0] = i;
  for (let j = 0; j <= n; j++) dp[0]![j] = j;

  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      let val = Math.min(
        dp[i - 1]![j]! + 1,
        dp[i]![j - 1]! + 1,
        dp[i - 1]![j - 1]! + cost,
      );
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) {
        val = Math.min(val, dp[i - 2]![j - 2]! + cost);
      }
      dp[i]![j] = val;
    }
  }
  return dp[m]![n]!;
}

/**
 * A phrase counts only from the start of a word, so "ai" is not found inside "bai" or "trai dat".
 * Longer phrases may continue ("black holes"); short ones must be the whole word.
 */
function mentions(norm: string, phrase: string): boolean {
  const text = ` ${norm.replace(/[^a-z0-9]+/g, ' ')} `;
  return text.includes(phrase.length <= 3 ? ` ${phrase} ` : ` ${phrase}`);
}

export function expandQueryWithSynonyms(rawQuery: string): string[] {
  const norm = stripNaturalQuestionNoise(rawQuery);
  const terms = new Set(tokenizeNormalized(norm));
  for (const group of SYNONYM_GROUPS) {
    if (group.some((phrase) => mentions(norm, phrase))) {
      for (const phrase of group) {
        for (const tok of tokenizeNormalized(phrase)) {
          terms.add(tok);
        }
      }
    }
  }
  return Array.from(terms);
}

export class KnowledgeSearchIndex {
  private docs: SearchDocument[] = [];
  private docTokens: string[][] = [];
  private docLengths: number[] = [];
  private df = new Map<string, number>();
  private postings = new Map<string, Array<{ idx: number; tf: number }>>();
  private vocab: string[] = [];
  private avgLen = 1;

  constructor(docs: SearchDocument[] = []) {
    this.build(docs);
  }

  build(docs: SearchDocument[]): void {
    this.docs = docs;
    this.docTokens = [];
    this.docLengths = [];
    this.df.clear();
    this.postings.clear();
    let totalTokens = 0;

    for (let i = 0; i < docs.length; i++) {
      const doc = docs[i]!;
      const tokens = tokenizeNormalized(`${doc.titleNorm} ${doc.titleNorm} ${doc.keywords}`);
      this.docTokens.push(tokens);
      this.docLengths.push(tokens.length);
      totalTokens += tokens.length;

      const localTf = new Map<string, number>();
      for (const tok of tokens) {
        localTf.set(tok, (localTf.get(tok) ?? 0) + 1);
      }
      for (const [tok, count] of localTf.entries()) {
        this.df.set(tok, (this.df.get(tok) ?? 0) + 1);
        const bucket = this.postings.get(tok);
        if (bucket) bucket.push({ idx: i, tf: count });
        else this.postings.set(tok, [{ idx: i, tf: count }]);
      }
    }
    this.vocab = Array.from(this.df.keys());
    this.avgLen = docs.length > 0 ? Math.max(1, totalTokens / docs.length) : 1;
  }

  search(
    rawQuery: string,
    options: {
      kind?: SearchEntityKind;
      kinds?: SearchEntityKind[];
      domainId?: string;
      categoryId?: string;
      limit?: number;
      readingStatus?: 'unread' | 'in_progress' | 'read';
      readingStatusById?: Record<string, 'unread' | 'in_progress' | 'read'>;
    } = {},
  ): SearchResult[] {
    const queryNorm = stripNaturalQuestionNoise(rawQuery);
    if (!queryNorm) return [];
    const queryExact = normalizeExact(rawQuery);
    const queryFolded = tokenizeNormalized(queryNorm).join(' ');
    const queryHasMarks = hasVietnameseMarks(queryExact);

    const allowedKinds = options.kinds ? new Set(options.kinds) : null;
    const baseTokens = tokenizeNormalized(queryNorm);
    const expandedTokens = expandQueryWithSynonyms(rawQuery);
    const limit = options.limit ?? 30;
    const nDocs = this.docs.length;
    const k1 = 1.5;
    const b = 0.75;

    const scores = new Map<number, number>();
    const matchedByDoc = new Map<number, string[]>();

    for (const term of expandedTokens) {
      const isBase = baseTokens.includes(term);
      const weight = isBase ? 1.0 : 0.45;
      const directList = this.postings.get(term);

      if (directList && directList.length > 0) {
        const dfVal = this.df.get(term) ?? 1;
        const idf = Math.log(1 + (nDocs - dfVal + 0.5) / (dfVal + 0.5));
        for (const { idx, tf } of directList) {
          const doc = this.docs[idx]!;
          if (options.kind && doc.kind !== options.kind) continue;
          if (allowedKinds && !allowedKinds.has(doc.kind)) continue;
          if (options.domainId && doc.domainId !== options.domainId) continue;
          if (options.categoryId && doc.categoryId !== options.categoryId) continue;
          const len = this.docLengths[idx] ?? 1;
          const bm25 = (tf * (k1 + 1)) / (tf + k1 * (1 - b + b * (len / this.avgLen)));
          scores.set(idx, (scores.get(idx) ?? 0) + idf * bm25 * weight);
          const list = matchedByDoc.get(idx);
          if (list) {
            if (!list.includes(term)) list.push(term);
          } else {
            matchedByDoc.set(idx, [term]);
          }
        }
        continue;
      }

      // Fuzzy prefix / Damerau-Levenshtein fallback on compact vocabulary
      if (isBase && term.length >= 4) {
        for (const vTok of this.vocab) {
          const isPrefix = vTok.startsWith(term);
          const isTypo = !isPrefix && Math.abs(vTok.length - term.length) <= 1 && damerauLevenshtein(term, vTok) <= 1;
          if (!isPrefix && !isTypo) continue;
          const factor = isPrefix ? 0.65 : 0.55;
          const post = this.postings.get(vTok);
          if (!post) continue;
          const dfVal = this.df.get(vTok) ?? 1;
          const idf = Math.log(1 + (nDocs - dfVal + 0.5) / (dfVal + 0.5));
          for (const { idx, tf } of post) {
            const doc = this.docs[idx]!;
            if (options.kind && doc.kind !== options.kind) continue;
            if (allowedKinds && !allowedKinds.has(doc.kind)) continue;
            if (options.domainId && doc.domainId !== options.domainId) continue;
            if (options.categoryId && doc.categoryId !== options.categoryId) continue;
            const len = this.docLengths[idx] ?? 1;
            const effTf = tf * factor;
            const bm25 = (effTf * (k1 + 1)) / (effTf + k1 * (1 - b + b * (len / this.avgLen)));
            scores.set(idx, (scores.get(idx) ?? 0) + idf * bm25);
            const list = matchedByDoc.get(idx);
            if (list) {
              if (!list.includes(term)) list.push(term);
            } else {
              matchedByDoc.set(idx, [term]);
            }
          }
        }
      }
    }

    const results: SearchResult[] = [];
    for (const [idx, baseScore] of scores.entries()) {
      const doc = this.docs[idx]!;
      if (options.readingStatus && options.readingStatusById) {
        const st = options.readingStatusById[doc.id] ?? 'unread';
        if (st !== options.readingStatus) continue;
      }

      let score = baseScore;
      // With marks typed, a title that agrees only after folding ("đồng hồ" for "Đông Hồ") earns less.
      const marksAgree = !queryHasMarks || ` ${normalizeExact(doc.title)} `.includes(` ${queryExact} `);
      if (doc.titleNorm === queryNorm) score += marksAgree ? 20 : 6;
      else if (doc.titleNorm.includes(queryNorm)) score += marksAgree ? 14 : 4;
      else if (doc.keywords.includes(queryNorm)) score += 6;
      score += exactNameBonus(doc.exact, queryExact, queryFolded);

      if (doc.kind === 'story' || doc.kind === 'anthology') {
        score += 3.5;
      }
      if (doc.kind === 'what_if' && stripVietnameseDiacritics(rawQuery).includes('neu')) {
        score += 1.5;
      }

      if (score > 0.25) {
        results.push({ doc, score, matchedTerms: matchedByDoc.get(idx) ?? [] });
      }
    }

    results.sort((a, bItem) => bItem.score - a.score);
    return results.slice(0, limit);
  }
}
