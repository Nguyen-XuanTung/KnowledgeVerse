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
  const candDir = path.join(ROOT_DIR, 'content', 'what-if', 'candidates');
  const files = fs
    .readdirSync(candDir)
    .filter((f) => f.endsWith('.json'))
    .sort();

  const byQuestion = new Map<string, string>();
  const byIdHint = new Map<string, string>();
  for (const art of corpus.whatIfArticles) {
    byQuestion.set(normalizeQ(art.question), art.id);
    byIdHint.set(`wic-${art.id.slice(3)}`, art.id);
  }

  let totalPublished = 0;
  let totalCandidates = 0;

  for (const file of files) {
    const full = path.join(candDir, file);
    const candidates = JSON.parse(fs.readFileSync(full, 'utf8')) as WhatIfCandidate[];
    let dirty = false;
    const updated = candidates.map((c) => {
      const matchedId = byQuestion.get(normalizeQ(c.question)) ?? byIdHint.get(c.candidateId);
      if (matchedId) {
        totalPublished++;
        if (c.status !== 'published' || c.publishedArticleId !== matchedId) {
          dirty = true;
          return {
            ...c,
            status: 'published' as const,
            publishedArticleId: matchedId,
          };
        }
      }
      return c;
    });
    totalCandidates += updated.length;
    if (dirty) {
      fs.writeFileSync(full, JSON.stringify(updated, null, 2) + '\n', 'utf8');
    }
  }

  console.log(`Synced ${files.length} candidate files: ${totalPublished} published / ${totalCandidates} total candidates.`);
}

main();
