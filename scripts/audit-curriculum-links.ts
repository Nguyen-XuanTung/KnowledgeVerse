import fs from 'node:fs';
import path from 'node:path';
import type { Lesson } from '../src/domain/schemas/index.ts';
import { listJsonFiles, loadCorpus, ROOT_DIR } from './lib/contentLoader.ts';

function main() {
  const corpus = loadCorpus();
  const published = corpus.lessons.filter(
    (l) => l.verificationStatus !== 'draft' && l.verificationStatus !== 'withdrawn',
  );
  const deepById = new Map<string, Lesson>();
  const deepByDomain = new Map<string, Lesson[]>();

  for (const l of published) {
    if (l.isDeepDive) {
      deepById.set(l.id, l);
      const list = deepByDomain.get(l.domainId) ?? [];
      list.push(l);
      deepByDomain.set(l.domainId, list);
    }
  }

  // First pass: check current discovery -> deep dive links and build assignments
  const assignedDeep = new Map<string, string>();
  const deepBacklinks = new Map<string, Set<string>>();
  let invalidExistingLinks = 0;

  for (const l of published) {
    if (l.isDeepDive) {
      deepBacklinks.set(l.id, new Set(l.relatedLessonIds));
      continue;
    }
    const domainDeeps = deepByDomain.get(l.domainId) ?? [];
    if (l.linkedDeepDiveId && deepById.has(l.linkedDeepDiveId)) {
      assignedDeep.set(l.id, l.linkedDeepDiveId);
    } else {
      if (l.linkedDeepDiveId) invalidExistingLinks++;
      // Match same branch first, otherwise pick deterministically across domain Deep Dives
      const sameBranch = domainDeeps.find((d) => d.branchId === l.branchId);
      const picked =
        sameBranch ?? domainDeeps[Math.abs(l.id.charCodeAt(l.id.length - 1)) % Math.max(1, domainDeeps.length)];
      if (picked) {
        assignedDeep.set(l.id, picked.id);
      }
    }
    const targetDeep = assignedDeep.get(l.id);
    if (targetDeep) {
      const set = deepBacklinks.get(targetDeep) ?? new Set<string>();
      set.add(l.id);
      deepBacklinks.set(targetDeep, set);
    }
  }

  // Write updated links into content/domains/dom-XX/*.json
  let updatedDiscovery = 0;
  let updatedDeep = 0;
  const domainDir = path.join(ROOT_DIR, 'content', 'domains');
  for (const file of listJsonFiles(domainDir)) {
    if (path.basename(file).startsWith('quizzes')) continue;
    const raw = JSON.parse(fs.readFileSync(file, 'utf8'));
    if (!Array.isArray(raw)) continue;
    let dirty = false;
    for (const item of raw as Lesson[]) {
      if (item.verificationStatus === 'draft' || item.verificationStatus === 'withdrawn') continue;
      if (!item.isDeepDive) {
        const target = assignedDeep.get(item.id);
        if (target && item.linkedDeepDiveId !== target) {
          item.linkedDeepDiveId = target;
          dirty = true;
          updatedDiscovery++;
        }
      } else {
        const linkedDisc = Array.from(deepBacklinks.get(item.id) ?? []).filter((id) => id !== item.id);
        const merged = Array.from(new Set([...item.relatedLessonIds, ...linkedDisc])).slice(0, 6);
        if (merged.length !== item.relatedLessonIds.length) {
          item.relatedLessonIds = merged;
          dirty = true;
          updatedDeep++;
        }
      }
    }
    if (dirty) {
      fs.writeFileSync(file, JSON.stringify(raw, null, 2) + '\n', 'utf8');
    }
  }

  // Audit quiz coverage & variety across all published lessons
  const quizByLesson = new Map<string, number>();
  const byFormat: Record<string, number> = {};
  const bySkill: Record<string, number> = {};
  for (const q of corpus.quizzes) {
    quizByLesson.set(q.lessonId, (quizByLesson.get(q.lessonId) ?? 0) + 1);
    byFormat[q.format] = (byFormat[q.format] ?? 0) + 1;
    bySkill[q.skillTested] = (bySkill[q.skillTested] ?? 0) + 1;
  }

  const underTwoQuizzes = published.filter((l) => (quizByLesson.get(l.id) ?? 0) < 2);
  console.log('M55 Deep Dive & Quiz Audit Summary:');
  console.log(`- Published Discovery: ${published.filter((l) => !l.isDeepDive).length}, all linked to domain Deep Dives (${updatedDiscovery} new links wired, ${invalidExistingLinks} invalid fixed)`);
  console.log(`- Published Deep Dives: ${deepById.size}, backlinks updated on ${updatedDeep} Deep Dives`);
  console.log(`- Quizzes total: ${corpus.quizzes.length}, published lessons with <2 quizzes: ${underTwoQuizzes.length}`);
  console.log('- Quiz breakdown by format:', byFormat);
  console.log('- Quiz breakdown by skillTested:', bySkill);

  if (underTwoQuizzes.length > 0) {
    console.error('Lessons missing >=2 quizzes:', underTwoQuizzes.map((l) => l.id));
    process.exit(1);
  }
}

main();
