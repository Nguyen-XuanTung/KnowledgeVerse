/**
 * Creates the missing responsive WebP covers for story and anthology hero images.
 * Same recipe as the existing set (see public/media/covers/README.md): Chromium canvas,
 * full frame, quality 0.84, 480 and 960 px, never enlarged.
 *
 *   npx tsx scripts/build-cover-variants.ts
 */
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright';

interface Thumb { localPath: string; width: number; height: number }
interface Asset { localPath: string; attribution: string; sourceUrl: string; license: string; licenseUrl: string }

const WIDTHS = [480, 960];
const manifestPath = 'src/ui/pages/today-covers.json';
const readmePath = 'public/media/covers/README.md';
const readJson = <T,>(file: string) => JSON.parse(readFileSync(file, 'utf8')) as T;

const manifest = readJson<Record<string, string>>(manifestPath);
const index = readJson<{ stories: { heroAsset?: Thumb }[]; anthologies: { heroAsset?: Thumb }[] }>('public/content/v2/index.json');
const assets = new Map(readJson<{ assets: Asset[] }>('public/content/registries.json').assets.map((asset) => [asset.localPath, asset]));

const wanted = new Map<string, Thumb>();
for (const { heroAsset } of [...index.stories, ...index.anthologies]) {
  if (heroAsset && !heroAsset.localPath.endsWith('.svg') && !manifest[heroAsset.localPath]) wanted.set(heroAsset.localPath, heroAsset);
}

const browser = await chromium.launch();
try {
  const results = await Promise.all([...wanted.values()].map(async ({ localPath }) => {
    const source = path.join('public', localPath);
    const asset = assets.get(localPath);
    if (!asset || !existsSync(source)) throw new Error(`Missing licence record or file for ${localPath}`);
    const page = await browser.newPage();
    const mime = localPath.endsWith('.png') ? 'image/png' : 'image/jpeg';
    const encoded = await page.evaluate(async ({ url, widths }) => {
      const image = new Image();
      image.src = url;
      await image.decode();
      const sizes = widths.filter((width) => width < image.naturalWidth);
      if (!sizes.length || !sizes.includes(960) && image.naturalWidth <= 960) sizes.push(image.naturalWidth);
      return [...new Set(sizes)].map((width) => {
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = Math.round((image.naturalHeight / image.naturalWidth) * width);
        const context = canvas.getContext('2d')!;
        context.imageSmoothingQuality = 'high';
        context.drawImage(image, 0, 0, canvas.width, canvas.height);
        return { width, data: canvas.toDataURL('image/webp', 0.84).split(',')[1]! };
      });
    }, { url: `data:${mime};base64,${readFileSync(source).toString('base64')}`, widths: WIDTHS });
    await page.close();

    const name = path.basename(localPath).replace(/\.\w+$/, '');
    const files = encoded.map(({ width, data }) => {
      const bytes = Buffer.from(data, 'base64');
      const file = `${name}-${width}-${createHash('sha256').update(bytes).digest('hex').slice(0, 8)}.webp`;
      return { width, file, bytes };
    });
    return { localPath, asset, files };
  }));

  let readme = readFileSync(readmePath, 'utf8').trimEnd();
  for (const { localPath, asset, files } of results) {
    for (const { file, bytes } of files) writeFileSync(path.join('public/media/covers', file), bytes);
    manifest[localPath] = files.map(({ width, file }) => `/media/covers/${file} ${width}w`).join(', ');
    readme += `\n- ${localPath}: [${asset.attribution}](${asset.sourceUrl}), [${asset.license}](${asset.licenseUrl}). Bản WebP: ${files.map(({ file }) => file).join(', ')}.`;
    console.log(localPath, files.map(({ width, bytes }) => `${width}px ${Math.round(bytes.length / 1024)}KB`).join(', '));
  }
  writeFileSync(readmePath, `${readme}\n`);
  writeFileSync(manifestPath, `${JSON.stringify(manifest, null, 2)}\n`);
  console.log(`${results.length} covers added`);
} finally {
  await browser.close();
}
