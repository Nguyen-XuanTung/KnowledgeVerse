import fs from 'node:fs';
import path from 'node:path';
import { WhatIfCandidateSchema, type WhatIfCandidate } from '../src/domain/schemas/index.ts';
import { CANDIDATES_PART1 } from './data/whatIfCandidatesPart1.ts';
import { CANDIDATES_PART2 } from './data/whatIfCandidatesPart2.ts';
import { ROOT_DIR } from './lib/contentLoader.ts';

function sanitizeProse(text: string): string {
  return text.replace(/[\u2014\u2013]/g, ', ').replace(/\s-\s/g, ' đến ');
}

function main() {
  const merged = { ...CANDIDATES_PART1, ...CANDIDATES_PART2 };
  const out: WhatIfCandidate[] = [];

  for (let g = 1; g <= 30; g++) {
    const groupId = `wig-${String(g).padStart(2, '0')}`;
    const tuples = merged[groupId];
    if (!tuples || tuples.length !== 30) {
      throw new Error(`Expected 30 candidate tuples for ${groupId}, got ${tuples?.length ?? 0}`);
    }
    tuples.forEach(([question, feasibilityCategory, primaryDomainId, corePrinciples, whyInteresting], idx) => {
      const candidateId = `wic-${String(g).padStart(2, '0')}-${String(idx + 1).padStart(3, '0')}`;
      const record: WhatIfCandidate = WhatIfCandidateSchema.parse({
        candidateId,
        groupId,
        question: sanitizeProse(question),
        feasibilityCategory,
        primaryDomainId,
        corePrinciples: corePrinciples.map(sanitizeProse),
        whyInteresting: sanitizeProse(whyInteresting),
        status: 'candidate',
      });
      out.push(record);
    });
  }

  const outPath = path.join(ROOT_DIR, 'content', 'what-if', 'candidates', 'candidates-v1.json');
  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  fs.writeFileSync(outPath, JSON.stringify(out, null, 2) + '\n', 'utf8');
  console.log(`Generated ${out.length} classified What If? candidate questions -> ${outPath}`);
}

main();
