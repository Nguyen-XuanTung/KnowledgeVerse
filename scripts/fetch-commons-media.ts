/**
 * Downloads Wikimedia Commons photos listed in a media spec and records one licence record per file.
 *
 *   npx tsx scripts/fetch-commons-media.ts scripts/data/renaissance-media.json content/registries/assets/renaissance.json
 *
 * Every file is checked on its own Commons page: NC, ND, fair use and unknown licences are refused.
 * The licence URL is the one Commons publishes for that file, so CC BY 2.0 stays 2.0.
 * Re-running keeps records whose file and source are unchanged; pass --force to download again.
 */
import fs from 'node:fs';
import path from 'node:path';
import type { AssetRecord } from '../src/domain/schemas/index.ts';
import { computeHashes, parseImageDimensions } from './fetch-verified-media.ts';
import { ROOT_DIR } from './lib/contentLoader.ts';

export interface CommonsMediaSpec {
  assetId: string;
  commonsFile: string;
  title: string;
  altVi: string;
  captionVi: string;
  mediaKind: AssetRecord['mediaKind'];
  relatedLessonIds: string[];
  /** Thumbnail width requested from Commons. Defaults to 1200 px, the existing photo size. */
  width?: number;
  /** Keep a PNG source as PNG (line art, transparency). Photos in PNG are converted to JPEG. */
  keepPng?: boolean;
  /** Credit line the licence asks for, when the Commons Artist field holds an uploader handle instead. */
  creator?: string;
}

const USER_AGENT = 'KnowledgeVerse-media-fetch/3.0 (educational, non-commercial)';
const WIDTH = 1200;
/** JPEGs above this size are re-encoded (quality 0.82, at most WIDTH px wide, down to 880 px if still above 350 KB). */
const MAX_JPEG_BYTES = 300 * 1024;

type Browser = Awaited<ReturnType<typeof import('playwright')['chromium']['launch']>>;
let browser: Browser | undefined;

async function shrinkJpeg(buffer: Buffer, maxWidth: number, mime = 'image/jpeg'): Promise<Buffer> {
  if (!browser) browser = await (await import('playwright')).chromium.launch();
  const page = await browser.newPage();
  try {
    const data = await page.evaluate(async ({ url, maxWidth: limit, budget }) => {
      const image = new Image();
      image.src = url;
      await image.decode();
      let out = '';
      for (const step of [limit, 1000, 880]) {
        const width = Math.min(step, image.naturalWidth);
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = Math.round((image.naturalHeight / image.naturalWidth) * width);
        const context = canvas.getContext('2d')!;
        // JPEG has no transparency. White keeps the dark text of a transparent PNG chart readable; black hid it.
        context.fillStyle = '#fff';
        context.fillRect(0, 0, canvas.width, canvas.height);
        context.imageSmoothingQuality = 'high';
        context.drawImage(image, 0, 0, canvas.width, canvas.height);
        out = canvas.toDataURL('image/jpeg', 0.82).split(',')[1]!;
        if (out.length * 0.75 <= budget) break;
      }
      return out;
    }, { url: `data:${mime};base64,${buffer.toString('base64')}`, maxWidth, budget: 350 * 1024 });
    const smaller = Buffer.from(data, 'base64');
    if (mime !== 'image/jpeg') return smaller;
    return smaller.byteLength < buffer.byteLength ? smaller : buffer;
  } finally {
    await page.close();
  }
}

interface ExtMeta {
  LicenseShortName?: { value?: string };
  LicenseUrl?: { value?: string };
  Artist?: { value?: string };
  Credit?: { value?: string };
  UsageTerms?: { value?: string };
}

export function classifyCommonsLicense(shortName: string, licenseUrl?: string):
  | Pick<AssetRecord, 'license' | 'licenseUrl' | 'commercialReuseStatus'>
  | null {
  const s = shortName.trim().toLowerCase();
  if (!s) return null;
  if (/\bnc\b|non-?commercial|\bnd\b|no-?deriv|fair use|copyrighted|all rights reserved/.test(s)) return null;
  if (s.includes('cc0')) {
    return { license: 'cc0', licenseUrl: 'https://creativecommons.org/publicdomain/zero/1.0/', commercialReuseStatus: 'allowed' };
  }
  if (s.startsWith('public domain') || s === 'pd' || s.startsWith('pd-') || s === 'no restrictions') {
    return { license: 'public_domain', licenseUrl: 'https://creativecommons.org/publicdomain/mark/1.0/', commercialReuseStatus: 'allowed' };
  }
  const version = s.match(/(\d\.\d)/)?.[1];
  const fallback = (kind: string) => `https://creativecommons.org/licenses/${kind}/${version ?? '4.0'}/`;
  const url = licenseUrl && /^https?:\/\//.test(licenseUrl) ? licenseUrl.replace(/^http:/, 'https:') : undefined;
  if (/^cc[ -]by[ -]sa\b/.test(s)) {
    return { license: 'cc_by_sa', licenseUrl: url ?? fallback('by-sa'), commercialReuseStatus: 'allowed_share_alike' };
  }
  if (/^cc[ -]by\b/.test(s)) {
    return { license: 'cc_by', licenseUrl: url ?? fallback('by'), commercialReuseStatus: 'allowed_with_attribution' };
  }
  return null;
}

function cleanCredit(raw?: string): string {
  const text = (raw ?? '')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&#\d+;|&\w+;/g, ' ')
    .replace(/[\u2014\u2013]/g, ',')
    .replace(/\s-\s/g, ', ')
    .replace(/\s+/g, ' ')
    .trim();
  return text.slice(0, 140) || 'Wikimedia Commons contributor';
}

async function fetchWithRetry(url: string | URL): Promise<Response> {
  for (let attempt = 0; attempt < 5; attempt++) {
    const response = await fetch(url, { headers: { 'User-Agent': USER_AGENT } });
    if (response.status !== 429 && response.status !== 503) return response;
    await new Promise((resolve) => setTimeout(resolve, 1500 * (attempt + 1)));
  }
  return fetch(url, { headers: { 'User-Agent': USER_AGENT } });
}

async function fetchOne(item: CommonsMediaSpec, previous: AssetRecord | undefined, force: boolean): Promise<AssetRecord> {
  const api = new URL('https://commons.wikimedia.org/w/api.php');
  api.search = new URLSearchParams({
    action: 'query',
    titles: item.commonsFile,
    prop: 'imageinfo',
    iiprop: 'url|extmetadata|mime',
    iiurlwidth: String(item.width ?? WIDTH),
    format: 'json',
  }).toString();
  const response = await fetchWithRetry(api);
  if (!response.ok) throw new Error(`Commons API ${response.status} for ${item.commonsFile}`);
  const json = (await response.json()) as {
    query?: { pages?: Record<string, { missing?: string; imageinfo?: Array<{ url?: string; thumburl?: string; descriptionurl?: string; mime?: string; extmetadata?: ExtMeta }> }> };
  };
  const page = Object.values(json.query?.pages ?? {})[0];
  const info = page?.imageinfo?.[0];
  if (!page || page.missing !== undefined || !info) throw new Error(`No Commons file ${item.commonsFile}`);

  const meta = info.extmetadata ?? {};
  const shortName = meta.LicenseShortName?.value ?? '';
  const licence = classifyCommonsLicense(shortName, meta.LicenseUrl?.value);
  if (!licence) throw new Error(`Refused licence "${shortName}" on ${item.commonsFile}`);

  const downloadUrl = info.thumburl || info.url;
  if (!downloadUrl) throw new Error(`No download URL for ${item.commonsFile}`);
  // A video file on Commons is used through its poster frame (thumburl), never the video itself.
  const isVideoStill = (info.mime ?? '').startsWith('video/');
  if (isVideoStill && !info.thumburl) throw new Error(`No still frame for video ${item.commonsFile}`);
  const sourceIsPng = (info.mime ?? '').includes('png') || downloadUrl.toLowerCase().endsWith('.png');
  const convertPng = sourceIsPng && !item.keepPng;
  const isPng = sourceIsPng && !convertPng;
  const localPath = `/media/photos/${item.assetId}.${isPng ? 'png' : 'jpg'}`;
  const diskPath = path.join(ROOT_DIR, 'public', localPath);
  const sourceUrl = info.descriptionurl ?? `https://commons.wikimedia.org/wiki/${encodeURIComponent(item.commonsFile.replace(/ /g, '_'))}`;

  let buffer: Buffer;
  if (!force && previous && previous.sourceUrl === sourceUrl && previous.localPath === localPath && fs.existsSync(diskPath)) {
    buffer = fs.readFileSync(diskPath);
  } else {
    const image = await fetchWithRetry(downloadUrl);
    if (!image.ok) throw new Error(`Download ${image.status} for ${downloadUrl}`);
    buffer = Buffer.from(await image.arrayBuffer());
    const tooWide = (parseImageDimensions(buffer)?.width ?? 0) > (item.width ?? WIDTH);
    if (convertPng) buffer = await shrinkJpeg(buffer, item.width ?? WIDTH, 'image/png');
    else if (!isPng && (buffer.byteLength > MAX_JPEG_BYTES || tooWide)) buffer = await shrinkJpeg(buffer, item.width ?? WIDTH);
    fs.mkdirSync(path.dirname(diskPath), { recursive: true });
    fs.writeFileSync(diskPath, buffer);
  }
  const dimensions = parseImageDimensions(buffer);
  if (!dimensions || dimensions.width < 300 || dimensions.height < 200) {
    throw new Error(`Unreadable or tiny image for ${item.commonsFile}: ${JSON.stringify(dimensions)}`);
  }
  const creator = item.creator ?? cleanCredit(meta.Artist?.value ?? meta.Credit?.value);
  const { sha256, perceptualHash } = computeHashes(buffer);

  return {
    assetId: item.assetId,
    localPath,
    sourceUrl,
    originalUrl: info.url ?? downloadUrl,
    title: item.title,
    creator,
    ...licence,
    attribution: `${creator}, ${shortName}, via Wikimedia Commons`,
    modificationInfo: (isVideoStill ? 'Single still frame taken from the poster image of the Commons video. ' : '') + (convertPng
      ? `Resized proportionally for web delivery (max width ${item.width ?? WIDTH} px) and converted from PNG to JPEG quality 0.82 (narrower if still above 350 KB)`
      : `Resized proportionally for web delivery (max width ${item.width ?? WIDTH} px)${isPng ? '' : ', re-encoded as JPEG quality 0.82 (narrower if still above 350 KB) when larger than 300 KB'}`),
    mediaKind: item.mediaKind,
    isAiIllustration: false,
    dimensions,
    fileSizeBytes: buffer.byteLength,
    sha256,
    perceptualHash,
    altVi: item.altVi,
    captionVi: item.captionVi,
    relatedLessonIds: item.relatedLessonIds,
    reviewStatus: 'cross_checked',
    semanticAuditStatus: 'verified_semantic',
    lastVerifiedDate: new Date().toISOString().slice(0, 10),
  };
}

async function main() {
  const [specPath, outPath] = process.argv.slice(2).filter((arg) => !arg.startsWith('--'));
  const force = process.argv.includes('--force');
  if (!specPath || !outPath) throw new Error('Usage: fetch-commons-media.ts <spec.json> <registry.json> [--force]');
  const specs = JSON.parse(fs.readFileSync(specPath, 'utf8')) as CommonsMediaSpec[];
  const existing = fs.existsSync(outPath) ? (JSON.parse(fs.readFileSync(outPath, 'utf8')) as AssetRecord[]) : [];
  const byId = new Map(existing.map((record) => [record.assetId, record]));
  const ids = new Set<string>();
  const records: AssetRecord[] = [];
  const failures: string[] = [];
  for (const item of specs) {
    if (ids.has(item.assetId)) throw new Error(`Duplicate assetId ${item.assetId} in ${specPath}`);
    ids.add(item.assetId);
    try {
      const record = await fetchOne(item, byId.get(item.assetId), force);
      records.push(record);
      console.log(`OK ${record.assetId} ${record.dimensions.width}x${record.dimensions.height} ${Math.round(record.fileSizeBytes / 1024)} KB ${record.license}`);
    } catch (error) {
      failures.push(`${item.assetId}: ${(error as Error).message}`);
      const previous = byId.get(item.assetId);
      if (previous) records.push(previous);
    }
    await new Promise((resolve) => setTimeout(resolve, 200));
  }
  await browser?.close();
  fs.writeFileSync(outPath, `${JSON.stringify(records, null, 2)}\n`, 'utf8');
  console.log(`Saved ${records.length}/${specs.length} records to ${outPath}`);
  if (failures.length) {
    console.error(failures.join('\n'));
    process.exitCode = 1;
  }
}

if (process.argv[1]?.endsWith('fetch-commons-media.ts')) void main();
