import fs from 'node:fs';
import path from 'node:path';
import type { Lesson } from '../src/domain/schemas/index.ts';
import { listJsonFiles, ROOT_DIR } from './lib/contentLoader.ts';

function splitLongParagraph(para: string, maxLen = 480): string {
  if (para.length <= maxLen) return para;

  // First try splitting numbered subpoints like "; (2) " or ". (2) "
  if (para.length > maxLen && /[;.]\s+\(\d+\)\s/.test(para)) {
    const itemSplit = para.replace(/([;.])\s+(\(\d+\)\s)/g, '$1\n\n$2');
    if (itemSplit !== para) {
      return itemSplit
        .split('\n\n')
        .map((p) => splitLongParagraph(p, maxLen))
        .join('\n\n');
    }
  }

  // Split at sentence endings or semicolons while keeping math delimiters ($...$) balanced
  const segments: string[] = [];
  let current = '';
  let inMath = false;

  for (let i = 0; i < para.length; i++) {
    const ch = para[i]!;
    current += ch;
    if (ch === '$') {
      inMath = !inMath;
    }
    if (!inMath && (ch === '.' || ch === '!' || ch === '?') && para[i + 1] === ' ') {
      const nextChar = para[i + 2];
      if (nextChar && nextChar !== ')' && !/^\d$/.test(nextChar)) {
        segments.push(current.trim());
        current = '';
        i++; // skip space
      }
    } else if (!inMath && ch === ';' && para[i + 1] === ' ' && para.length > maxLen) {
      segments.push(current.trim());
      current = '';
      i++;
    }
  }
  if (current.trim()) segments.push(current.trim());
  // Fallback for single long sentence (> maxLen): split before colon list or ", trong khi " / ", đồng thời "
  if (segments.length <= 1 && para.length > maxLen) {
    const colonIdx = para.indexOf(': (1)');
    if (colonIdx > 80) {
      return `${para.slice(0, colonIdx + 1).trim()}\n\n${splitLongParagraph(para.slice(colonIdx + 2).trim(), maxLen)}`;
    }
    const commaMatch = para.match(/,\s+(?:trong khi|đồng thời|còn|nhằm|sau đó)\s+/i);
    if (commaMatch && commaMatch.index && commaMatch.index > 140 && para.length - commaMatch.index > 120) {
      const splitPos = commaMatch.index;
      const first = `${para.slice(0, splitPos).trim()}.`;
      const secondRaw = para.slice(splitPos + 2).trim();
      const second = secondRaw.charAt(0).toUpperCase() + secondRaw.slice(1);
      return `${first}\n\n${second}`;
    }
  }
  if (segments.length <= 1) return para;

  const chunks: string[] = [];
  let buf = '';
  for (const s of segments) {
    if (buf && buf.length + 1 + s.length > 420) {
      chunks.push(buf);
      buf = s;
    } else {
      buf = buf ? `${buf} ${s}` : s;
    }
  }
  if (buf) chunks.push(buf);
  return chunks.join('\n\n');
}

function splitField(value: string): { text: string; changed: boolean } {
  const parts = value.split('\n\n').map((p) => splitLongParagraph(p));
  const next = parts.join('\n\n');
  return { text: next, changed: next !== value };
}

function main() {
  let filesModified = 0;
  let fieldsSplit = 0;
  let remainingOver520 = 0;

  for (const file of listJsonFiles(path.join(ROOT_DIR, 'content', 'domains'))) {
    const base = path.basename(file);
    if (base.startsWith('quizzes')) continue;
    const raw = JSON.parse(fs.readFileSync(file, 'utf8')) as Lesson | Lesson[];
    const list = Array.isArray(raw) ? raw : [raw];
    let dirty = false;

    for (const lesson of list) {
      const qRes = splitField(lesson.quickSummary);
      if (qRes.changed && lesson.quickSummary.split('\n\n').some((p) => p.length > 520)) {
        lesson.quickSummary = qRes.text;
        fieldsSplit++;
        dirty = true;
      }
      const expKeys = ['context', 'explanation', 'everydayExample', 'mechanism'] as const;
      for (const k of expKeys) {
        const res = splitField(lesson.exploreSections[k]);
        if (res.changed) {
          lesson.exploreSections[k] = res.text;
          fieldsSplit++;
          dirty = true;
        }
      }
      const deepKeys = [
        'foundationalConcepts',
        'detailedMechanism',
        'empiricalData',
        'keyExperimentsOrMethods',
        'scholarlyPerspectives',
        'limitsAndOpenQuestions',
      ] as const;
      for (const k of deepKeys) {
        const res = splitField(lesson.deepLayer[k]);
        if (res.changed) {
          lesson.deepLayer[k] = res.text;
          fieldsSplit++;
          dirty = true;
        }
      }

      const checkFields = [
        lesson.quickSummary,
        lesson.exploreSections.context,
        lesson.exploreSections.explanation,
        lesson.exploreSections.everydayExample,
        lesson.exploreSections.mechanism,
        lesson.deepLayer.foundationalConcepts,
        lesson.deepLayer.detailedMechanism,
        lesson.deepLayer.empiricalData,
        lesson.deepLayer.keyExperimentsOrMethods,
        lesson.deepLayer.scholarlyPerspectives,
        lesson.deepLayer.limitsAndOpenQuestions,
      ];
      for (const f of checkFields) {
        for (const p of f.split('\n\n')) {
          if (p.length > 520) remainingOver520++;
        }
      }
    }

    if (dirty) {
      fs.writeFileSync(file, JSON.stringify(Array.isArray(raw) ? list : list[0], null, 2) + '\n', 'utf8');
      filesModified++;
    }
  }

  console.log({ filesModified, fieldsSplit, remainingOver520 });
}

main();
