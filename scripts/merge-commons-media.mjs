// Adds newly fetched Commons photos to the Renaissance registries without touching existing records.
//
// scripts/fetch-commons-media.ts rewrites its output registry with only the specs it is given, so fetch new
// photos into a temporary registry first, then merge:
//
//   npx tsx scripts/fetch-commons-media.ts new-spec.json new-registry.json
//   node scripts/merge-commons-media.mjs new-spec.json new-registry.json
//
// Records whose assetId already exists are skipped and reported, never replaced.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const [specFile, registryFile] = process.argv.slice(2);
if (!specFile || !registryFile) {
  console.error('Usage: node scripts/merge-commons-media.mjs <spec.json> <fetched-registry.json>');
  process.exit(1);
}
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = (file) => JSON.parse(fs.readFileSync(file, 'utf8'));
const targets = [
  ['content/registries/assets/renaissance-photos.json', read(registryFile)],
  ['scripts/data/renaissance-media.json', read(specFile)],
];
for (const [relative, additions] of targets) {
  const file = path.join(root, relative);
  const records = read(file);
  const known = new Set(records.map((record) => record.assetId));
  let added = 0;
  for (const record of additions) {
    if (known.has(record.assetId)) {
      console.log(`skip existing ${record.assetId}`);
      continue;
    }
    records.push(record);
    known.add(record.assetId);
    added += 1;
  }
  fs.writeFileSync(file, `${JSON.stringify(records, null, 2)}\n`);
  console.log(`${relative} +${added} = ${records.length}`);
}
