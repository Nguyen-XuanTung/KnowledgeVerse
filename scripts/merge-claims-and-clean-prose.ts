import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import type { ClaimRecord } from '../src/domain/schemas/index.ts';

const SCRATCH_DIR = process.env.SCRATCH_DIR || path.join(os.tmpdir(), 'knowledgeverse-scratch');
const ROOT = process.cwd();

function stripInlineLatexDelimiters(text: string): string {
  // Strip $...$ wrappers in plain prose fields rendered without KaTeX, preserving currency or simple numbers
  return text.replace(/\$([^$\n]{1,60})\$/g, (_m, inner: string) => {
    return inner
      .replace(/\\frac\{([^}]+)\}\{([^}]+)\}/g, '($1)/($2)')
      .replace(/\\times/g, '×')
      .replace(/\\cdot/g, '·')
      .replace(/\\approx/g, '≈')
      .replace(/\\lambda/g, 'λ')
      .replace(/\\gamma/g, 'γ')
      .replace(/\\pi/g, 'π')
      .replace(/\\sigma/g, 'σ')
      .replace(/\\Delta/g, 'Δ')
      .replace(/\\/g, '');
  });
}

function cleanObjectProse(val: unknown, parentKey = ''): unknown {
  if (typeof val === 'string') {
    if (parentKey === 'latex') return val;
    return stripInlineLatexDelimiters(val);
  }
  if (Array.isArray(val)) {
    return val.map((item) => cleanObjectProse(item, parentKey));
  }
  if (val && typeof val === 'object') {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(val)) {
      out[k] = cleanObjectProse(v, k);
    }
    return out;
  }
  return val;
}

function walkJsonFiles(dir: string): string[] {
  if (!fs.existsSync(dir)) return [];
  const out: string[] = [];
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) out.push(...walkJsonFiles(p));
    else if (e.isFile() && e.name.endsWith('.json')) out.push(p);
  }
  return out;
}

function main() {
  // 1. Merge all claims_pilot_*.json and claims_wave_*.json into content/registries/claims.json
  const claimFiles = fs
    .readdirSync(SCRATCH_DIR)
    .filter((f) => /^claims_(?:pilot|wave)_.*\.json$/.test(f))
    .sort();
  const byId = new Map<string, ClaimRecord>();
  for (const f of claimFiles) {
    const arr = JSON.parse(fs.readFileSync(path.join(SCRATCH_DIR, f), 'utf8')) as ClaimRecord[];
    for (const c of arr) {
      byId.set(c.claimId, c);
    }
  }
  fs.writeFileSync(
    path.join(ROOT, 'content', 'registries', 'claims.json'),
    JSON.stringify(Array.from(byId.values()), null, 2) + '\n',
    'utf8',
  );

  // 2. Clean raw $...$ wrappers from plain prose in lessons, quizzes, myths, big-questions, timelines
  const targetDirs = ['domains', 'myths', 'big-questions', 'timelines'];
  let cleanedFiles = 0;
  for (const d of targetDirs) {
    for (const filePath of walkJsonFiles(path.join(ROOT, 'content', d))) {
      const orig = fs.readFileSync(filePath, 'utf8');
      const parsed = JSON.parse(orig) as unknown;
      const cleaned = cleanObjectProse(parsed);
      const next = JSON.stringify(cleaned, null, 2) + '\n';
      if (next !== orig) {
        fs.writeFileSync(filePath, next, 'utf8');
        cleanedFiles++;
      }
    }
  }

  console.log(`Merged ${byId.size} claims from ${claimFiles.length} shards. Normalized inline math delimiters in ${cleanedFiles} content files.`);
}

main();
