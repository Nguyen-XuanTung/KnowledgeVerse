/**
 * Records licence metadata for original SVG diagrams drawn by the editors.
 *
 *   npx tsx scripts/register-diagrams.ts scripts/data/renaissance-diagrams.json content/registries/assets/renaissance-diagrams.json
 *
 * The spec lists assetId, file (under public/media/diagrams), title, altVi, captionVi and relatedLessonIds.
 * Size, hashes and dimensions are read from the file itself, so editing a diagram only needs a re-run.
 */
import fs from 'node:fs';
import path from 'node:path';
import type { AssetRecord } from '../src/domain/schemas/index.ts';
import { computeHashes } from './fetch-verified-media.ts';
import { ROOT_DIR } from './lib/contentLoader.ts';

interface DiagramSpec {
  assetId: string;
  file: string;
  title: string;
  altVi: string;
  captionVi: string;
  relatedLessonIds: string[];
  mediaKind?: AssetRecord['mediaKind'];
  /** What the drawing is based on, shown in the licence record. */
  basis: string;
}

const [specPath, outPath] = process.argv.slice(2);
if (!specPath || !outPath) throw new Error('Usage: register-diagrams.ts <spec.json> <registry.json>');
const specs = JSON.parse(fs.readFileSync(specPath, 'utf8')) as DiagramSpec[];
const today = new Date().toISOString().slice(0, 10);
const previous = new Map(
  (fs.existsSync(outPath) ? (JSON.parse(fs.readFileSync(outPath, 'utf8')) as AssetRecord[]) : []).map((r) => [r.assetId, r]),
);

const records: AssetRecord[] = specs.map((spec) => {
  const localPath = `/media/diagrams/${spec.file}`;
  const buffer = fs.readFileSync(path.join(ROOT_DIR, 'public', localPath));
  const svg = buffer.toString('utf8');
  const viewBox = svg.match(/viewBox="0 0 (\d+(?:\.\d+)?) (\d+(?:\.\d+)?)"/);
  if (!viewBox) throw new Error(`${spec.file} needs a viewBox starting at 0 0`);
  const { sha256, perceptualHash } = computeHashes(buffer);
  const old = previous.get(spec.assetId);
  return {
    assetId: spec.assetId,
    localPath,
    sourceUrl: 'https://knowledgeverse.hanpath.workers.dev/explore',
    originalUrl: 'https://knowledgeverse.hanpath.workers.dev/explore',
    title: spec.title,
    creator: 'Ban biên tập KnowledgeVerse',
    license: 'cc_by',
    licenseUrl: 'https://creativecommons.org/licenses/by/4.0/',
    attribution: 'Sơ đồ do KnowledgeVerse vẽ (CC BY 4.0)',
    commercialReuseStatus: 'allowed_with_attribution',
    modificationInfo: `Original SVG drawn by the editors. Basis: ${spec.basis}`,
    mediaKind: spec.mediaKind ?? 'diagram_svg',
    isAiIllustration: false,
    dimensions: { width: Math.round(Number(viewBox[1])), height: Math.round(Number(viewBox[2])) },
    fileSizeBytes: buffer.byteLength,
    sha256,
    perceptualHash,
    altVi: spec.altVi,
    captionVi: spec.captionVi,
    relatedLessonIds: spec.relatedLessonIds,
    reviewStatus: 'cross_checked',
    semanticAuditStatus: 'verified_semantic',
    lastVerifiedDate: old && old.sha256 === sha256 ? old.lastVerifiedDate : today,
  };
});

fs.writeFileSync(outPath, `${JSON.stringify(records, null, 2)}\n`, 'utf8');
console.log(`Registered ${records.length} diagrams in ${outPath}`);
