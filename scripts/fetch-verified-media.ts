import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import type { AssetRecord } from '../src/domain/schemas/index.ts';

export interface MediaFetchSpec {
  assetId: string;
  commonsTitle?: string;
  commonsSearch?: string;
  titleVi: string;
  altVi: string;
  captionVi: string;
  mediaKind: AssetRecord['mediaKind'];
  relatedLessonIds: string[];
}

export function computeHashes(buf: Buffer): { sha256: string; perceptualHash: string } {
  const sha256 = crypto.createHash('sha256').update(buf).digest('hex');
  const d = crypto.createHash('blake2b512').update(buf.subarray(0, Math.min(buf.length, 65536))).digest('hex');
  return { sha256, perceptualHash: d.slice(0, 16) };
}

export function parseImageDimensions(buf: Buffer): { width: number; height: number } | null {
  // PNG: signature 89 50 4E 47, IHDR width at offset 16..20, height at 20..24
  if (buf.length >= 24 && buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47) {
    return { width: buf.readUInt32BE(16), height: buf.readUInt32BE(20) };
  }
  // JPEG: FF D8 ... SOFn markers
  if (buf.length >= 4 && buf[0] === 0xff && buf[1] === 0xd8) {
    let i = 2;
    while (i + 9 < buf.length) {
      if (buf[i] !== 0xff) {
        i++;
        continue;
      }
      const marker = buf[i + 1]!;
      if (marker === 0xd9 || marker === 0xda) break;
      const segLen = buf.readUInt16BE(i + 2);
      if (
        (marker >= 0xc0 && marker <= 0xc3) ||
        (marker >= 0xc5 && marker <= 0xc7) ||
        (marker >= 0xc9 && marker <= 0xcb) ||
        (marker >= 0xcd && marker <= 0xcf)
      ) {
        return { width: buf.readUInt16BE(i + 7), height: buf.readUInt16BE(i + 5) };
      }
      if (segLen < 2) break;
      i += 2 + segLen;
    }
  }
  // WebP: RIFF....WEBP
  if (buf.length >= 30 && buf.toString('ascii', 0, 4) === 'RIFF' && buf.toString('ascii', 8, 12) === 'WEBP') {
    const chunk = buf.toString('ascii', 12, 16);
    if (chunk === 'VP8X') {
      const w = 1 + (buf[24]! | (buf[25]! << 8) | (buf[26]! << 16));
      const h = 1 + (buf[27]! | (buf[28]! << 8) | (buf[29]! << 16));
      return { width: w, height: h };
    }
    if (chunk === 'VP8 ' && buf.length >= 30) {
      return { width: buf.readUInt16LE(26) & 0x3fff, height: buf.readUInt16LE(28) & 0x3fff };
    }
    if (chunk === 'VP8L' && buf.length >= 25) {
      const b0 = buf[21]!;
      const b1 = buf[22]!;
      const b2 = buf[23]!;
      const b3 = buf[24]!;
      const bits = b0 | (b1 << 8) | (b2 << 16) | (b3 << 24);
      const w = (bits & 0x3fff) + 1;
      const h = ((bits >> 14) & 0x3fff) + 1;
      return { width: w, height: h };
    }
  }
  return null;
}

export function mapLicenseString(raw: string): {
  license: AssetRecord['license'];
  licenseUrl: string;
  commercialReuseStatus: AssetRecord['commercialReuseStatus'];
} | null {
  const s = raw.toLowerCase();
  if (!s || s.includes('nc') || s.includes('noncommercial') || s.includes('nd') || s.includes('noderivatives') || s.includes('fair use') || s.includes('copyrighted')) {
    return null;
  }
  if (s.includes('cc0')) {
    return {
      license: 'cc0',
      licenseUrl: 'https://creativecommons.org/publicdomain/zero/1.0/',
      commercialReuseStatus: 'allowed',
    };
  }
  if (s.includes('public domain') || s === 'pd' || s.startsWith('pd-') || s.includes('nasa')) {
    return {
      license: 'public_domain',
      licenseUrl: 'https://creativecommons.org/publicdomain/mark/1.0/',
      commercialReuseStatus: 'allowed',
    };
  }
  if (s.includes('cc-by-sa') || s.includes('cc by-sa')) {
    return {
      license: 'cc_by_sa',
      licenseUrl: 'https://creativecommons.org/licenses/by-sa/4.0/',
      commercialReuseStatus: 'allowed_share_alike',
    };
  }
  if (s.includes('cc-by') || s.includes('cc by')) {
    return {
      license: 'cc_by',
      licenseUrl: 'https://creativecommons.org/licenses/by/4.0/',
      commercialReuseStatus: 'allowed_with_attribution',
    };
  }
  return null;
}

async function resolveCommonsTitle(query: string): Promise<string | null> {
  const u = new URL('https://commons.wikimedia.org/w/api.php');
  u.searchParams.set('action', 'query');
  u.searchParams.set('list', 'search');
  u.searchParams.set('srnamespace', '6');
  u.searchParams.set('srlimit', '3');
  u.searchParams.set('srsearch', `${query} filetype:bitmap`);
  u.searchParams.set('format', 'json');
  u.searchParams.set('origin', '*');
  const r = await fetch(u, {
    headers: { 'User-Agent': 'KnowledgeVerseEducationalBuilder/1.1 (https://github.com/Nguyen-XuanTung/KnowledgeVerse)' },
  });
  if (!r.ok) return null;
  const j = (await r.json()) as { query?: { search?: Array<{ title: string }> } };
  const first = j.query?.search?.[0]?.title;
  return first ?? null;
}

export async function fetchWikimediaImage(spec: MediaFetchSpec, outDir: string): Promise<AssetRecord | null> {
  let title = spec.commonsTitle;
  if (!title && spec.commonsSearch) {
    title = (await resolveCommonsTitle(spec.commonsSearch)) ?? undefined;
  }
  if (!title) return null;

  const apiUrl = new URL('https://commons.wikimedia.org/w/api.php');
  apiUrl.searchParams.set('action', 'query');
  apiUrl.searchParams.set('titles', title);
  apiUrl.searchParams.set('prop', 'imageinfo');
  apiUrl.searchParams.set('iiprop', 'url|size|mime|extmetadata');
  apiUrl.searchParams.set('iiurlwidth', '640');
  apiUrl.searchParams.set('format', 'json');
  apiUrl.searchParams.set('origin', '*');

  const resp = await fetch(apiUrl, {
    headers: { 'User-Agent': 'KnowledgeVerseEducationalBuilder/1.1 (https://github.com/Nguyen-XuanTung/KnowledgeVerse)' },
  });
  if (!resp.ok) return null;

  const data = (await resp.json()) as {
    query?: {
      pages?: Record<
        string,
        {
          imageinfo?: Array<{
            url: string;
            thumburl?: string;
            descriptionurl: string;
            width: number;
            height: number;
            thumbwidth?: number;
            thumbheight?: number;
            mime: string;
            extmetadata?: {
              LicenseShortName?: { value: string };
              LicenseUrl?: { value: string };
              Artist?: { value: string };
              ImageDescription?: { value: string };
            };
          }>;
        }
      >;
    };
  };

  const pages = data.query?.pages;
  if (!pages) return null;
  const page = Object.values(pages)[0];
  const info = page?.imageinfo?.[0];
  if (!info || !info.mime.startsWith('image/')) return null;

  const rawLicense = info.extmetadata?.LicenseShortName?.value ?? '';
  const mapped = mapLicenseString(rawLicense);
  if (!mapped) return null;

  const downloadUrl = info.thumburl ?? info.url;
  const imgResp = await fetch(downloadUrl, {
    headers: { 'User-Agent': 'KnowledgeVerseEducationalBuilder/1.1 (https://github.com/Nguyen-XuanTung/KnowledgeVerse)' },
  });
  if (!imgResp.ok) return null;

  const buf = Buffer.from(await imgResp.arrayBuffer());
  if (buf.length > 3 * 1024 * 1024 || buf.length < 1500) return null;

  const contentType = imgResp.headers.get('content-type') || info.mime;
  const ext = contentType.includes('png') ? 'png' : contentType.includes('webp') ? 'webp' : 'jpg';
  const fileName = `${spec.assetId}.${ext}`;
  fs.mkdirSync(outDir, { recursive: true });
  fs.writeFileSync(path.join(outDir, fileName), buf);

  const parsedDims = parseImageDimensions(buf);
  const dims = parsedDims ?? {
    width: info.thumbwidth ?? info.width ?? 640,
    height: info.thumbheight ?? info.height ?? 480,
  };

  const hashes = computeHashes(buf);
  const artistClean = (info.extmetadata?.Artist?.value ?? 'Wikimedia Commons contributor')
    .replace(/<[^>]+>/g, '')
    .replace(/\|/g, ',')
    .replace(/\u2014|\u2013/g, ',')
    .replace(/\s-\s/g, ', ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 120);

  return {
    assetId: spec.assetId,
    localPath: `/media/photos/${fileName}`,
    sourceUrl: info.descriptionurl,
    originalUrl: info.url,
    title: spec.titleVi,
    creator: artistClean || 'Wikimedia Commons contributor',
    license: mapped.license,
    licenseUrl: info.extmetadata?.LicenseUrl?.value || mapped.licenseUrl,
    attribution: `${artistClean || 'Tác giả trên Wikimedia Commons'} (${rawLicense || mapped.license})`.replace(/\u2014|\u2013/g, ',').replace(/\s-\s/g, ', '),
    commercialReuseStatus: mapped.commercialReuseStatus,
    modificationInfo: ext === 'jpg' ? 'Thu nhỏ hiển thị web tối đa 640px.' : 'Tối ưu kích thước hiển thị web.',
    mediaKind: spec.mediaKind,
    isAiIllustration: false,
    dimensions: dims,
    fileSizeBytes: buf.length,
    sha256: hashes.sha256,
    perceptualHash: hashes.perceptualHash,
    altVi: spec.altVi,
    captionVi: spec.captionVi,
    relatedLessonIds: spec.relatedLessonIds,
    reviewStatus: 'source_checked',
    semanticAuditStatus: 'unverified',
    lastVerifiedDate: new Date().toISOString().slice(0, 10),
  };
}
