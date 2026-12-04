import fs from 'node:fs';
import path from 'node:path';
import type { VideoRecord } from '../src/domain/schemas/index.ts';

export interface VideoVerifyResult {
  videoId: string;
  ok: boolean;
  title?: string;
  authorName?: string;
  statusCode: number;
  embeddable: boolean | null;
  hasViCaption: boolean | null;
  playabilityReason?: string;
}

export async function verifyYoutubeVideo(videoId: string): Promise<VideoVerifyResult> {
  const target = `https://www.youtube.com/watch?v=${videoId}`;
  const oembedUrl = `https://www.youtube.com/oembed?url=${encodeURIComponent(target)}&format=json`;
  let title: string | undefined;
  let authorName: string | undefined;
  let statusCode = 0;

  try {
    const resp = await fetch(oembedUrl, {
      headers: { 'User-Agent': 'KnowledgeVerseEducationalVerifier/1.1' },
    });
    statusCode = resp.status;
    if (!resp.ok) {
      return { videoId, ok: false, statusCode, embeddable: false, hasViCaption: null };
    }
    const json = (await resp.json()) as { title?: string; author_name?: string };
    title = json.title;
    authorName = json.author_name;
  } catch {
    return { videoId, ok: false, statusCode: 0, embeddable: null, hasViCaption: null };
  }

  let embeddable: boolean | null = null;
  let hasViCaption: boolean | null = null;
  let playabilityReason: string | undefined;

  try {
    const watchResp = await fetch(target, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
        'Accept-Language': 'vi,en;q=0.9',
      },
    });
    if (watchResp.ok) {
      const html = await watchResp.text();
      const statusMatch = html.match(/"playabilityStatus":\{"status":"([^"]+)"/);
      const playableMatch = html.match(/"playableInEmbed":(true|false)/);
      if (statusMatch?.[1] && statusMatch[1] !== 'OK') {
        playabilityReason = statusMatch[1];
        if (statusMatch[1] === 'ERROR' || statusMatch[1] === 'UNPLAYABLE') {
          return { videoId, ok: false, title, authorName, statusCode, embeddable: false, hasViCaption: null, playabilityReason };
        }
      }
      if (playableMatch?.[1]) {
        embeddable = playableMatch[1] === 'true';
      }
      if (html.includes('"captionTracks":[')) {
        hasViCaption = /"languageCode":"vi"/.test(html);
      }
    }
  } catch {
    // Keep embeddable/hasViCaption null (unverified) when watch-page probe is blocked
  }

  return { videoId, ok: true, title, authorName, statusCode, embeddable, hasViCaption, playabilityReason };
}

import { listJsonFiles } from './lib/contentLoader.ts';

async function verifyFile(filePath: string, updateFlag: boolean, today: string) {
  const videos = JSON.parse(fs.readFileSync(filePath, 'utf8')) as VideoRecord[];
  let okCount = 0;
  let failCount = 0;
  let externalOnlyCount = 0;
  let viCapCount = 0;

  const concurrency = 6;
  for (let i = 0; i < videos.length; i += concurrency) {
    const batch = videos.slice(i, i + concurrency);
    const results = await Promise.all(batch.map((v) => verifyYoutubeVideo(v.videoId)));
    batch.forEach((v, idx) => {
      const res = results[idx]!;
      if (res.ok) {
        okCount++;
        if (res.embeddable === false) externalOnlyCount++;
        if (res.hasViCaption === true) viCapCount++;
        if (updateFlag) {
          if (res.title) v.title = res.title;
          if (res.authorName) v.channel = res.authorName;
          v.availabilityStatus = 'available';
          v.embedStatus = res.embeddable === false ? 'external_only' : 'embeddable';
          if (res.hasViCaption === true) {
            v.captionAvailability = 'verified_captions';
            v.vietnameseCaptionAvailable = true;
          } else if (v.language === 'vi') {
            v.captionAvailability = res.hasViCaption === false ? 'auto_captions' : 'unverified';
            v.vietnameseCaptionAvailable = false;
          } else {
            v.captionAvailability = 'unverified';
            v.vietnameseCaptionAvailable = false;
          }
          v.lastCheckedDate = today;
        }
      } else {
        failCount++;
        console.warn(`Video ${v.videoId} (${v.title}) failed (${res.statusCode} ${res.playabilityReason ?? ''})`);
        if (updateFlag) {
          v.availabilityStatus = 'unavailable';
          v.lastCheckedDate = today;
        }
      }
    });
  }

  if (updateFlag) {
    fs.writeFileSync(filePath, JSON.stringify(videos, null, 2) + '\n', 'utf8');
  }
  return { total: videos.length, okCount, failCount, externalOnlyCount, viCapCount };
}

async function main() {
  const regDir = path.join(process.cwd(), 'content', 'registries');
  const files = [
    path.join(regDir, 'videos.json'),
    ...listJsonFiles(path.join(regDir, 'videos')),
  ].filter((f) => fs.existsSync(f));

  if (files.length === 0) {
    console.log('No video files found yet.');
    return;
  }

  const updateFlag = process.argv.includes('--update');
  const today = new Date().toISOString().slice(0, 10);
  let total = 0;
  let okCount = 0;
  let failCount = 0;
  let externalOnlyCount = 0;
  let viCapCount = 0;

  for (const f of files) {
    const r = await verifyFile(f, updateFlag, today);
    total += r.total;
    okCount += r.okCount;
    failCount += r.failCount;
    externalOnlyCount += r.externalOnlyCount;
    viCapCount += r.viCapCount;
  }

  console.log(
    `Verified ${total} videos (oEmbed + playability): ${okCount} available (${externalOnlyCount} external_only, ${viCapCount} confirmed vi captions), ${failCount} unavailable.`,
  );
  if (failCount > 0 && !updateFlag) {
    process.exit(1);
  }
}

if (import.meta.url === `file://${process.argv[1]}` || process.argv[1]?.endsWith('verify-videos.ts')) {
  void main();
}
