import fs from 'node:fs';
import path from 'node:path';
import { loadCorpus, ROOT_DIR } from './lib/contentLoader.ts';

const EM_OR_EN_DASH = /[\u2014\u2013]/;
const SPACED_HYPHEN = /\s-\s/;
const EMOJI_RE = /\p{Extended_Pictographic}/u;

const BANNED_CLICHES = [
  'hành trình đầy kỳ thú',
  'hãy cùng khám phá hành trình kỳ thú',
  'hãy tưởng tượng một thế giới',
  'trong thế giới không ngừng thay đổi',
  'minh chứng cho sức mạnh vô hạn',
  'chìa khóa mở ra cánh cửa',
  'bức tranh đầy màu sắc',
  'không chỉ đơn thuần là',
  'hãy cùng bước vào',
  'hãy cùng khám phá',
  'tóm lại có thể nói rằng',
  'không thể phủ nhận rằng',
  'đóng vai trò vô cùng quan trọng',
  'trên hành trình chinh phục tri thức',
];

const UNCALIBRATED_STAT_RE = /(?:hiện nay có|tính đến hiện tại|hiện có khoảng)\s+\d+/i;

function stripMathAndUrls(input: string): string {
  return input
    .replace(/^\s*-\s+/gm, '')
    .replace(/\$\$[\s\S]*?\$\$/g, ' ')
    .replace(/\$[^$\n]+\$/g, ' ')
    .replace(/(?:[A-Za-z0-9_%)\]]|\d)\s-\s(?=[A-Za-z0-9_([\]]|\d)/g, ' ')
    .replace(/https?:\/\/\S+/g, ' ');
}

function checkProse(location: string, text: string, errors: string[], checkTitleCase = false) {
  if (!text) return;
  const cleaned = stripMathAndUrls(text);

  if (EM_OR_EN_DASH.test(cleaned)) {
    errors.push(`[${location}] Contains forbidden em-dash or en-dash: "${text.slice(0, 90)}"`);
  }
  if (SPACED_HYPHEN.test(cleaned)) {
    errors.push(`[${location}] Contains forbidden spaced hyphen (" - "): "${text.slice(0, 90)}"`);
  }
  if (EMOJI_RE.test(cleaned)) {
    errors.push(`[${location}] Contains forbidden emoji: "${text.slice(0, 90)}"`);
  }

  const lower = cleaned.toLowerCase();
  for (const phrase of BANNED_CLICHES) {
    if (lower.includes(phrase)) {
      errors.push(`[${location}] Contains banned AI-slop phrase "${phrase}"`);
    }
  }

  if (UNCALIBRATED_STAT_RE.test(cleaned) && !/(?:năm\s+\d{4}|thế kỷ|\d{4})/i.test(cleaned)) {
    errors.push(`[${location}] Contains time-sensitive statistic without explicit reference year: "${text.slice(0, 90)}"`);
  }

  if (checkTitleCase) {
    const cleanedTitle = cleaned.replace(
      /\b(?:Mặt Trời|Hệ Mặt Trời|Trái Đất|Mặt Trăng|Ngân Hà|Việt Nam|Hoàng Sa|Trường Sa|Biển Đông|Ai Cập|La Mã|Hy Lạp|Trung Quốc|Ấn Độ|Đông Nam Á|Đông Sơn|Đại Việt|Tây Sơn|Nhà Lý|Nhà Trần|Nhà Lê|Nhà Nguyễn|Phục Hưng|Thế Chiến|Liên Hợp Quốc|Big Bang|Internet|DNA|RNA|ATP|CPU|AI|GDP|UNESCO|NASA|ESA)\b/g,
      ' ',
    );
    const words = cleanedTitle.trim().split(/\s+/).filter((w) => w.length > 2);
    if (words.length >= 5) {
      const capCount = words.filter((w) => /^\p{Lu}/u.test(w)).length;
      if (capCount / words.length >= 0.8) {
        errors.push(`[${location}] Suspicious English-style Title Case in Vietnamese heading: "${text}"`);
      }
    }
  }
}

function scanObjectStrings(prefix: string, value: unknown, errors: string[], titleKeys = new Set(['title', 'question', 'claim'])) {
  if (typeof value === 'string') {
    checkProse(prefix, value, errors);
    return;
  }
  if (Array.isArray(value)) {
    value.forEach((item, idx) => scanObjectStrings(`${prefix}[${idx}]`, item, errors, titleKeys));
    return;
  }
  if (value && typeof value === 'object') {
    const obj = value as Record<string, unknown>;
    const isExternalVideo = typeof obj.videoId === 'string' && typeof obj.canonicalUrl === 'string';
    for (const [k, v] of Object.entries(obj)) {
      if (
        k === 'latex' || k === 'formulaLatex' || k === 'url' || k === 'sourceUrl' || k === 'originalUrl' ||
        k === 'licenseUrl' || k === 'canonicalUrl' || k === 'embedUrl' || k === 'sha256' ||
        k === 'perceptualHash' || k === 'doi' || k === 'id' || k === 'slug' ||
        (isExternalVideo && (k === 'title' || k === 'channel'))
      ) {
        continue;
      }
      if (typeof v === 'string' && titleKeys.has(k)) {
        checkProse(`${prefix}.${k}`, v, errors, true);
      } else {
        scanObjectStrings(`${prefix}.${k}`, v, errors, titleKeys);
      }
    }
  }
}

function main() {
  const corpus = loadCorpus();
  const errors: string[] = [];

  scanObjectStrings('domains', corpus.domains, errors);
  scanObjectStrings('branches', corpus.branches, errors);
  scanObjectStrings('paths', corpus.paths, errors);
  scanObjectStrings('lessons', corpus.lessons, errors);
  scanObjectStrings('quizzes', corpus.quizzes, errors);
  scanObjectStrings('myths', corpus.myths, errors);
  scanObjectStrings('bigQuestions', corpus.bigQuestions, errors);
  scanObjectStrings('timelines', corpus.timelines, errors);
  scanObjectStrings('maps', corpus.maps, errors);
  scanObjectStrings('videos', corpus.videos, errors);
  scanObjectStrings('whatIfGroups', corpus.whatIfGroups, errors);
  scanObjectStrings('whatIfArticles', corpus.whatIfArticles, errors);
  scanObjectStrings('whatIfQuizzes', corpus.whatIfQuizzes, errors);
  scanObjectStrings('whatIfCandidates', corpus.whatIfCandidates, errors);
  scanObjectStrings('editorialCollections', corpus.editorialCollections, errors);

  // Check UI source files and markdown documentation for slop/emojis/em-dashes in user-facing text
  const mdFiles = fs
    .readdirSync(ROOT_DIR)
    .filter((f) => f.endsWith('.md'))
    .map((f) => path.join(ROOT_DIR, f));

  for (const mdPath of mdFiles) {
    const content = fs.readFileSync(mdPath, 'utf8');
    const lines = content.split(/\r?\n/);
    let inFence = false;
    lines.forEach((line, idx) => {
      if (line.trim().startsWith('```')) {
        inFence = !inFence;
        return;
      }
      if (inFence || line.trim().startsWith('|') || line.trim().startsWith('---')) return;
      checkProse(`${path.basename(mdPath)}:${idx + 1}`, line, errors);
    });
  }

  if (errors.length > 0) {
    console.error(`Anti-slop validation failed with ${errors.length} issue(s):`);
    for (const err of errors.slice(0, 60)) console.error(`  - ${err}`);
    if (errors.length > 60) console.error(`  ... and ${errors.length - 60} more`);
    process.exit(1);
  }

  console.log('Anti-slop validation passed with 0 issues.');
}

main();
