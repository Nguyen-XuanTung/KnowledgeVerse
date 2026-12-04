export type SearchEntityKind =
  | 'lesson'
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
  route: string;
  snippet: string;
  keywords: string;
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
  ['kien tao mang', 'plate tectonics', 'dong dat', 'nui lua'],
  ['he mat troi', 'solar system', 'hanh tinh', 'quy dao'],
];

export function stripVietnameseDiacritics(input: string): string {
  return input
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase();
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

export function expandQueryWithSynonyms(rawQuery: string): string[] {
  const norm = stripVietnameseDiacritics(rawQuery).trim();
  const terms = new Set(tokenizeNormalized(norm));
  for (const group of SYNONYM_GROUPS) {
    if (group.some((phrase) => norm.includes(phrase))) {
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
  private df = new Map<string, number>();
  private avgLen = 1;

  constructor(docs: SearchDocument[] = []) {
    this.build(docs);
  }

  build(docs: SearchDocument[]): void {
    this.docs = docs;
    this.docTokens = [];
    this.df.clear();
    let totalTokens = 0;

    for (const doc of docs) {
      const tokens = tokenizeNormalized(`${doc.titleNorm} ${doc.titleNorm} ${doc.keywords}`);
      this.docTokens.push(tokens);
      totalTokens += tokens.length;
      const seen = new Set(tokens);
      for (const tok of seen) {
        this.df.set(tok, (this.df.get(tok) ?? 0) + 1);
      }
    }
    this.avgLen = docs.length > 0 ? Math.max(1, totalTokens / docs.length) : 1;
  }

  search(
    rawQuery: string,
    options: { kind?: SearchEntityKind; domainId?: string; limit?: number } = {},
  ): SearchResult[] {
    const queryNorm = stripVietnameseDiacritics(rawQuery).trim();
    if (!queryNorm) return [];

    const baseTokens = tokenizeNormalized(queryNorm);
    const expandedTokens = expandQueryWithSynonyms(queryNorm);
    const limit = options.limit ?? 30;
    const nDocs = this.docs.length;
    const k1 = 1.5;
    const b = 0.75;

    const results: SearchResult[] = [];

    for (let i = 0; i < nDocs; i++) {
      const doc = this.docs[i]!;
      if (options.kind && doc.kind !== options.kind) continue;
      if (options.domainId && doc.domainId !== options.domainId) continue;

      const tokens = this.docTokens[i]!;
      const tf = new Map<string, number>();
      for (const tok of tokens) tf.set(tok, (tf.get(tok) ?? 0) + 1);

      let score = 0;
      const matchedTerms: string[] = [];

      // Exact phrase boost in title or keywords
      if (doc.titleNorm.includes(queryNorm)) {
        score += 14;
      } else if (doc.keywords.includes(queryNorm)) {
        score += 6;
      }

      for (const term of expandedTokens) {
        const isBase = baseTokens.includes(term);
        const weight = isBase ? 1.0 : 0.45;
        let freq = tf.get(term) ?? 0;

        // Prefix or typo tolerance for base query tokens >= 4 chars
        if (freq === 0 && isBase && term.length >= 4) {
          for (const [docTok, count] of tf.entries()) {
            if (docTok.startsWith(term)) {
              freq += count * 0.65;
              break;
            }
            if (Math.abs(docTok.length - term.length) <= 1 && damerauLevenshtein(term, docTok) <= 1) {
              freq += count * 0.55;
              break;
            }
          }
        }

        if (freq > 0) {
          const dfVal = this.df.get(term) ?? 1;
          const idf = Math.log(1 + (nDocs - dfVal + 0.5) / (dfVal + 0.5));
          const bm25 = (freq * (k1 + 1)) / (freq + k1 * (1 - b + b * (tokens.length / this.avgLen)));
          score += idf * bm25 * weight;
          if (!matchedTerms.includes(term)) matchedTerms.push(term);
        }
      }

      if (doc.titleNorm === queryNorm) score += 20;
      if (score > 0.25) {
        results.push({ doc, score, matchedTerms });
      }
    }

    results.sort((a, bItem) => bItem.score - a.score);
    return results.slice(0, limit);
  }
}
