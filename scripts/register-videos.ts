/**
 * Live-verify YouTube videos and add them to one registry file without
 * touching the others.
 *
 *   npx tsx scripts/register-videos.ts <seeds.json> <registry.json>
 *
 * Each seed carries the editorial fields (titleVi, summaryVi, takeaways...).
 * The script asks YouTube oEmbed and the watch page for the title, channel,
 * duration, embed permission and caption tracks. A seed whose video is
 * already registered in a different file is refused, so one video keeps one
 * record. If verification fails, the previous record (if any) is kept and the
 * process exits with code 1.
 */
import fs from 'node:fs';
import path from 'node:path';
import { VideoRecordSchema, type VideoRecord } from '../src/domain/schemas/index.ts';
import { ROOT_DIR } from './lib/contentLoader.ts';
import { verifyYoutubeVideo, type SubtitleKind } from './verify-videos.ts';

export interface VideoSeed {
  videoId: string;
  titleVi: string;
  domainId: string;
  relatedTopics: string[];
  learningObjectives: string[];
  whyWatch: string;
  summaryVi: string;
  keyConcepts: string[];
  verifiedKeyTakeaways: string[];
  difficulty: VideoRecord['difficulty'];
  relatedLessonIds?: string[];
}

function subtitleFields(kind: SubtitleKind): Pick<
  VideoRecord,
  'captionAvailability' | 'vietnameseCaptionAvailable' | 'vietnameseSubtitleKind'
> {
  switch (kind) {
    case 'manual_vi':
      return { captionAvailability: 'verified_captions', vietnameseCaptionAvailable: true, vietnameseSubtitleKind: 'manual_vi' };
    case 'auto_vi':
      return { captionAvailability: 'auto_captions', vietnameseCaptionAvailable: true, vietnameseSubtitleKind: 'auto_vi' };
    case 'auto_translate_only':
      return { captionAvailability: 'auto_translated', vietnameseCaptionAvailable: false, vietnameseSubtitleKind: 'auto_translate_only' };
    case 'none':
      return { captionAvailability: 'none', vietnameseCaptionAvailable: false, vietnameseSubtitleKind: 'none' };
    default:
      return { captionAvailability: 'unverified', vietnameseCaptionAvailable: false, vietnameseSubtitleKind: 'unverified' };
  }
}

function registeredElsewhere(registryPath: string): Map<string, string> {
  const dir = path.join(ROOT_DIR, 'content', 'registries', 'videos');
  const owner = new Map<string, string>();
  const target = path.resolve(registryPath);
  for (const name of fs.readdirSync(dir)) {
    if (!name.endsWith('.json')) continue;
    const file = path.join(dir, name);
    if (path.resolve(file) === target) continue;
    const records = JSON.parse(fs.readFileSync(file, 'utf8')) as Array<{ videoId: string }>;
    for (const r of records) owner.set(r.videoId, name);
  }
  return owner;
}

async function main() {
  const [seedPath, registryPath] = process.argv.slice(2);
  if (!seedPath || !registryPath) {
    console.error('Usage: npx tsx scripts/register-videos.ts <seeds.json> <registry.json>');
    process.exit(2);
  }
  const seeds = JSON.parse(fs.readFileSync(seedPath, 'utf8')) as VideoSeed[];
  const existing: VideoRecord[] = fs.existsSync(registryPath)
    ? (JSON.parse(fs.readFileSync(registryPath, 'utf8')) as VideoRecord[])
    : [];
  const byId = new Map(existing.map((r) => [r.videoId, r]));
  const elsewhere = registeredElsewhere(registryPath);
  const today = new Date().toISOString().slice(0, 10);
  let failed = 0;

  for (const seed of seeds) {
    const other = elsewhere.get(seed.videoId);
    if (other) {
      console.error(`SKIP ${seed.videoId}: already registered in ${other}`);
      failed += 1;
      continue;
    }
    const res = await verifyYoutubeVideo(seed.videoId);
    if (!res.ok || !res.title || !res.authorName) {
      console.error(`FAIL ${seed.videoId}: status=${res.statusCode} reason=${res.playabilityReason ?? 'unknown'}`);
      failed += 1;
      continue;
    }
    const record = VideoRecordSchema.parse({
      videoId: seed.videoId,
      platform: 'youtube',
      canonicalUrl: `https://www.youtube.com/watch?v=${seed.videoId}`,
      embedUrl: `https://www.youtube-nocookie.com/embed/${seed.videoId}`,
      title: res.title,
      titleVi: seed.titleVi,
      channel: res.authorName,
      durationSeconds: res.durationSeconds ?? null,
      language: 'en',
      ...subtitleFields(res.subtitleKind),
      verificationScope: 'oembed_and_caption_tracks',
      publishDate: null,
      domainId: seed.domainId,
      relatedTopics: seed.relatedTopics,
      learningObjectives: seed.learningObjectives,
      whyWatch: seed.whyWatch,
      summaryVi: seed.summaryVi,
      glossaryVi: [],
      keyConcepts: seed.keyConcepts,
      verifiedKeyTakeaways: seed.verifiedKeyTakeaways,
      verifiedTimestamps: [],
      relatedLessonIds: seed.relatedLessonIds ?? [],
      lastCheckedDate: today,
      availabilityStatus: 'available',
      embedStatus: res.embeddable === false ? 'external_only' : 'embeddable',
      licenseTerms: 'YouTube Standard License (embed via youtube-nocookie.com or open canonical YouTube link)',
      difficulty: seed.difficulty,
    });
    byId.set(seed.videoId, record);
    console.log(
      `OK ${record.videoId} | ${record.channel} | ${record.durationSeconds ?? '?'}s | ${record.embedStatus} | sub=${record.vietnameseSubtitleKind} | ${record.title}`,
    );
  }

  const order = [...existing.map((r) => r.videoId), ...seeds.map((s) => s.videoId)];
  const out = [...new Set(order)].map((id) => byId.get(id)).filter((r): r is VideoRecord => Boolean(r));
  fs.writeFileSync(registryPath, JSON.stringify(out, null, 2) + '\n', 'utf8');
  console.log(`Saved ${out.length} records to ${registryPath}`);
  if (failed > 0) process.exitCode = 1;
}

if (process.argv[1]?.endsWith('register-videos.ts')) void main();
