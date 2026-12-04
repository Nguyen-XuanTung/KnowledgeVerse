import fs from 'node:fs';
import path from 'node:path';
import type { VideoRecord } from '../src/domain/schemas/index.ts';

export interface OEmbedCheckResult {
  videoId: string;
  ok: boolean;
  title?: string;
  authorName?: string;
  statusCode: number;
}

export async function verifyYoutubeOEmbed(videoId: string): Promise<OEmbedCheckResult> {
  const target = `https://www.youtube.com/watch?v=${videoId}`;
  const oembedUrl = `https://www.youtube.com/oembed?url=${encodeURIComponent(target)}&format=json`;
  try {
    const resp = await fetch(oembedUrl, {
      headers: { 'User-Agent': 'KnowledgeVerseEducationalVerifier/1.0' },
    });
    if (!resp.ok) {
      return { videoId, ok: false, statusCode: resp.status };
    }
    const json = (await resp.json()) as { title?: string; author_name?: string };
    return {
      videoId,
      ok: true,
      title: json.title,
      authorName: json.author_name,
      statusCode: resp.status,
    };
  } catch {
    return { videoId, ok: false, statusCode: 0 };
  }
}

async function main() {
  const videosPath = path.join(process.cwd(), 'content', 'registries', 'videos.json');
  if (!fs.existsSync(videosPath)) {
    console.log('No videos.json found yet.');
    return;
  }
  const videos = JSON.parse(fs.readFileSync(videosPath, 'utf8')) as VideoRecord[];
  const updateFlag = process.argv.includes('--update');

  let okCount = 0;
  let failCount = 0;
  const today = new Date().toISOString().slice(0, 10);

  for (const v of videos) {
    const res = await verifyYoutubeOEmbed(v.videoId);
    if (res.ok) {
      okCount++;
      if (updateFlag) {
        if (res.title) v.title = res.title;
        if (res.authorName) v.channel = res.authorName;
        v.availabilityStatus = 'available';
        v.embedStatus = 'embeddable';
        v.lastCheckedDate = today;
      }
    } else {
      failCount++;
      console.warn(`Video ${v.videoId} (${v.title}) returned status ${res.statusCode}`);
      if (updateFlag) {
        v.availabilityStatus = 'unavailable';
        v.lastCheckedDate = today;
      }
    }
  }

  if (updateFlag) {
    fs.writeFileSync(videosPath, JSON.stringify(videos, null, 2) + '\n', 'utf8');
  }

  console.log(`Verified ${videos.length} videos via YouTube oEmbed: ${okCount} available, ${failCount} unavailable.`);
  if (failCount > 0 && !updateFlag) {
    process.exit(1);
  }
}

main();
