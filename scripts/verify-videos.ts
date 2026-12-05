import fs from 'node:fs';
import path from 'node:path';
import type { VideoRecord } from '../src/domain/schemas/index.ts';
import { listJsonFiles, ROOT_DIR } from './lib/contentLoader.ts';

export type SubtitleKind = 'manual_vi' | 'auto_vi' | 'auto_translate_only' | 'none' | 'unverified';

export interface VideoVerifyResult {
  videoId: string;
  ok: boolean;
  title?: string;
  authorName?: string;
  statusCode: number;
  embeddable: boolean | null;
  hasViCaption: boolean | null;
  subtitleKind: SubtitleKind;
  durationSeconds?: number | null;
  playabilityReason?: string;
}

function extractBalancedJson(source: string, anchor: string): unknown | null {
  const idx = source.indexOf(anchor);
  if (idx === -1) return null;
  const start = source.indexOf('{', idx + anchor.length);
  if (start === -1) return null;

  let depth = 0;
  let inString = false;
  let escaped = false;
  for (let i = start; i < source.length; i++) {
    const ch = source[i]!;
    if (inString) {
      if (escaped) {
        escaped = false;
      } else if (ch === '\\') {
        escaped = true;
      } else if (ch === '"') {
        inString = false;
      }
      continue;
    }
    if (ch === '"') {
      inString = true;
    } else if (ch === '{') {
      depth++;
    } else if (ch === '}') {
      depth--;
      if (depth === 0) {
        try {
          return JSON.parse(source.slice(start, i + 1));
        } catch {
          return null;
        }
      }
    }
  }
  return null;
}

export async function verifyYoutubeVideo(videoId: string): Promise<VideoVerifyResult> {
  const target = `https://www.youtube.com/watch?v=${videoId}`;
  const oembedUrl = `https://www.youtube.com/oembed?url=${encodeURIComponent(target)}&format=json`;
  let title: string | undefined;
  let authorName: string | undefined;
  let statusCode = 0;

  try {
    const resp = await fetch(oembedUrl, {
      headers: { 'User-Agent': 'KnowledgeVerseEducationalVerifier/1.2' },
    });
    statusCode = resp.status;
    if (!resp.ok) {
      return { videoId, ok: false, statusCode, embeddable: false, hasViCaption: null, subtitleKind: 'unverified' };
    }
    const json = (await resp.json()) as { title?: string; author_name?: string };
    title = json.title;
    authorName = json.author_name;
  } catch {
    return { videoId, ok: false, statusCode: 0, embeddable: null, hasViCaption: null, subtitleKind: 'unverified' };
  }

  let embeddable: boolean | null = null;
  let hasViCaption: boolean | null = null;
  let subtitleKind: SubtitleKind = 'unverified';
  let durationSeconds: number | null = null;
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
      const player = extractBalancedJson(html, 'ytInitialPlayerResponse =') as {
        playabilityStatus?: { status?: string; playableInEmbed?: boolean };
        videoDetails?: { lengthSeconds?: string };
        captions?: {
          playerCaptionsTracklistRenderer?: {
            captionTracks?: Array<{ languageCode?: string; kind?: string; isTranslatable?: boolean }>;
            translationLanguages?: Array<{ languageCode?: string }>;
          };
        };
      } | null;

      if (player) {
        const st = player.playabilityStatus?.status;
        if (st && st !== 'OK') {
          playabilityReason = st;
          if (st === 'ERROR' || st === 'UNPLAYABLE') {
            return {
              videoId,
              ok: false,
              title,
              authorName,
              statusCode,
              embeddable: false,
              hasViCaption: null,
              subtitleKind: 'none',
              playabilityReason,
            };
          }
        }
        if (typeof player.playabilityStatus?.playableInEmbed === 'boolean') {
          embeddable = player.playabilityStatus.playableInEmbed;
        }
        const parsedDur = Number(player.videoDetails?.lengthSeconds);
        if (Number.isFinite(parsedDur) && parsedDur > 0) {
          durationSeconds = Math.round(parsedDur);
        }

        const renderer = player.captions?.playerCaptionsTracklistRenderer;
        const tracks = renderer?.captionTracks ?? [];
        const translations = renderer?.translationLanguages ?? [];

        const viTracks = tracks.filter(
          (t) => t.languageCode === 'vi' || t.languageCode?.toLowerCase().startsWith('vi-'),
        );
        const manualVi = viTracks.find((t) => t.kind !== 'asr');
        const autoVi = viTracks.find((t) => t.kind === 'asr');

        if (manualVi) {
          subtitleKind = 'manual_vi';
          hasViCaption = true;
        } else if (autoVi) {
          subtitleKind = 'auto_vi';
          hasViCaption = true;
        } else if (
          tracks.length > 0 &&
          tracks.some((t) => t.isTranslatable !== false) &&
          translations.some((tl) => tl.languageCode === 'vi')
        ) {
          subtitleKind = 'auto_translate_only';
          hasViCaption = false;
        } else {
          subtitleKind = 'none';
          hasViCaption = false;
        }
      } else {
        const statusMatch = html.match(/"playabilityStatus":\{"status":"([^"]+)"/);
        const playableMatch = html.match(/"playableInEmbed":(true|false)/);
        if (statusMatch?.[1] && statusMatch[1] !== 'OK') {
          playabilityReason = statusMatch[1];
          if (statusMatch[1] === 'ERROR' || statusMatch[1] === 'UNPLAYABLE') {
            return {
              videoId,
              ok: false,
              title,
              authorName,
              statusCode,
              embeddable: false,
              hasViCaption: null,
              subtitleKind: 'none',
              playabilityReason,
            };
          }
        }
        if (playableMatch?.[1]) {
          embeddable = playableMatch[1] === 'true';
        }
      }
    }
  } catch {
    // Leave subtitleKind unverified when watch-page fetch fails
  }

  return {
    videoId,
    ok: true,
    title,
    authorName,
    statusCode,
    embeddable,
    hasViCaption,
    subtitleKind,
    durationSeconds,
    playabilityReason,
  };
}

function mapSubtitleFields(kind: SubtitleKind): {
  captionAvailability: VideoRecord['captionAvailability'];
  vietnameseCaptionAvailable: boolean;
  vietnameseSubtitleKind: VideoRecord['vietnameseSubtitleKind'];
} {
  switch (kind) {
    case 'manual_vi':
      return {
        captionAvailability: 'verified_captions',
        vietnameseCaptionAvailable: true,
        vietnameseSubtitleKind: 'manual_vi',
      };
    case 'auto_vi':
      return {
        captionAvailability: 'auto_captions',
        vietnameseCaptionAvailable: true,
        vietnameseSubtitleKind: 'auto_vi',
      };
    case 'auto_translate_only':
      return {
        captionAvailability: 'auto_translated',
        vietnameseCaptionAvailable: false,
        vietnameseSubtitleKind: 'auto_translate_only',
      };
    case 'none':
      return {
        captionAvailability: 'none',
        vietnameseCaptionAvailable: false,
        vietnameseSubtitleKind: 'none',
      };
    default:
      return {
        captionAvailability: 'unverified',
        vietnameseCaptionAvailable: false,
        vietnameseSubtitleKind: 'unverified',
      };
  }
}

async function verifyFile(filePath: string, updateFlag: boolean, today: string) {
  const videos = JSON.parse(fs.readFileSync(filePath, 'utf8')) as VideoRecord[];
  let okCount = 0;
  let failCount = 0;
  let externalOnlyCount = 0;
  const counts: Record<SubtitleKind, number> = {
    manual_vi: 0,
    auto_vi: 0,
    auto_translate_only: 0,
    none: 0,
    unverified: 0,
  };

  const concurrency = 5;
  for (let i = 0; i < videos.length; i += concurrency) {
    const batch = videos.slice(i, i + concurrency);
    const results = await Promise.all(batch.map((v) => verifyYoutubeVideo(v.videoId)));
    batch.forEach((v, idx) => {
      const res = results[idx]!;
      if (res.ok) {
        okCount++;
        if (res.embeddable === false) externalOnlyCount++;
        counts[res.subtitleKind]++;
        if (updateFlag) {
          if (res.title) v.title = res.title;
          if (res.authorName) v.channel = res.authorName;
          if (!v.durationSeconds && res.durationSeconds) {
            v.durationSeconds = res.durationSeconds;
          }
          v.availabilityStatus = 'available';
          v.embedStatus = res.embeddable === false ? 'external_only' : 'embeddable';
          const mapped = mapSubtitleFields(res.subtitleKind);
          v.captionAvailability = mapped.captionAvailability;
          v.vietnameseCaptionAvailable = mapped.vietnameseCaptionAvailable;
          v.vietnameseSubtitleKind = mapped.vietnameseSubtitleKind;
          v.verificationScope = 'oembed_and_caption_tracks';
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
  return { total: videos.length, okCount, failCount, externalOnlyCount, counts };
}

async function main() {
  const regDir = path.join(ROOT_DIR, 'content', 'registries');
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
  const counts: Record<SubtitleKind, number> = {
    manual_vi: 0,
    auto_vi: 0,
    auto_translate_only: 0,
    none: 0,
    unverified: 0,
  };

  for (const f of files) {
    const r = await verifyFile(f, updateFlag, today);
    total += r.total;
    okCount += r.okCount;
    failCount += r.failCount;
    externalOnlyCount += r.externalOnlyCount;
    for (const k of Object.keys(counts) as SubtitleKind[]) {
      counts[k] += r.counts[k];
    }
  }

  const auditPath = path.join(ROOT_DIR, 'docs', 'audit', 'video-verification-audit.json');
  fs.mkdirSync(path.dirname(auditPath), { recursive: true });
  fs.writeFileSync(
    auditPath,
    JSON.stringify(
      {
        checkedAt: today,
        verificationScope: 'oembed_and_caption_tracks',
        total,
        available: okCount,
        unavailable: failCount,
        externalOnly: externalOnlyCount,
        subtitleBreakdown: counts,
      },
      null,
      2,
    ) + '\n',
    'utf8',
  );

  console.log(
    `Verified ${total} videos (oEmbed + ytInitialPlayerResponse captionTracks): ${okCount} available (${externalOnlyCount} external_only), subtitles: manual_vi=${counts.manual_vi}, auto_vi=${counts.auto_vi}, auto_translate_only=${counts.auto_translate_only}, none=${counts.none}, unverified=${counts.unverified}; ${failCount} unavailable.`,
  );
  if (failCount > 0 && !updateFlag) {
    process.exit(1);
  }
}

if (import.meta.url === `file://${process.argv[1]}` || process.argv[1]?.endsWith('verify-videos.ts')) {
  void main();
}
