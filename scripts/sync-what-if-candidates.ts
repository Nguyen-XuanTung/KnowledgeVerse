import fs from 'node:fs';
import path from 'node:path';
import type { WhatIfCandidate } from '../src/domain/schemas/index.ts';
import { loadCorpus, ROOT_DIR } from './lib/contentLoader.ts';

function normalizeQ(s: string): string {
  return s
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function main() {
  const corpus = loadCorpus();
  const candPath = path.join(ROOT_DIR, 'content', 'what-if', 'candidates', 'candidates-v1.json');
  const candidates = JSON.parse(fs.readFileSync(candPath, 'utf8')) as WhatIfCandidate[];

  const byQuestion = new Map<string, string>();
  const byIdHint = new Map<string, string>();
  for (const art of corpus.whatIfArticles) {
    byQuestion.set(normalizeQ(art.question), art.id);
    // wi-XX-YYY maps cleanly to wic-XX-YYY
    byIdHint.set(`wic-${art.id.slice(3)}`, art.id);
  }

  let publishedCount = 0;
  const updated = candidates.map((c) => {
    const matchedId = byQuestion.get(normalizeQ(c.question)) ?? byIdHint.get(c.candidateId);
    if (matchedId) {
      publishedCount++;
      return {
        ...c,
        status: 'published' as const,
        publishedArticleId: matchedId,
      };
    }
    return c;
  });

  fs.writeFileSync(candPath, JSON.stringify(updated, null, 2) + '\n', 'utf8');
  console.log(`Synced candidates-v1.json: ${publishedCount} published / ${updated.length} total candidates.`);
}

main();
