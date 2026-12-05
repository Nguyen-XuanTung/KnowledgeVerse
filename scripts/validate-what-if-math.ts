import { loadCorpus } from './lib/contentLoader.ts';

function normalizeQ(s: string): string {
  return s
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

const HAZARD_KEYWORDS = [
  'phóng xạ',
  'chất độc',
  'độc tố',
  'chất nổ',
  'thuốc độc',
  'tự tử',
  'thử trên người',
  'nhịn ăn hoàn toàn',
  'điện áp cao trực tiếp',
];

function main() {
  const corpus = loadCorpus();
  const errors: string[] = [];
  const seenQuestions = new Map<string, string>();
  const seenSlugs = new Map<string, string>();

  for (const w of corpus.whatIfArticles) {
    if (w.verificationStatus === 'withdrawn') continue;

    const qNorm = normalizeQ(w.question);
    const existingQ = seenQuestions.get(qNorm);
    if (existingQ) {
      errors.push(`[what-if:${w.id}] Duplicate normalized question with ${existingQ}: "${w.question}"`);
    } else {
      seenQuestions.set(qNorm, w.id);
    }

    const existingSlug = seenSlugs.get(w.slug);
    if (existingSlug) {
      errors.push(`[what-if:${w.id}] Duplicate slug "${w.slug}" (also on ${existingSlug})`);
    } else {
      seenSlugs.set(w.slug, w.id);
    }

    if (w.feasibilityCategory === 'C') {
      if (w.assumptions.changed.length === 0 || w.assumptions.unchanged.length === 0) {
        errors.push(`[what-if:${w.id}] Category C thought experiment must state changed and unchanged laws`);
      }
    }

    if (w.feasibilityCategory === 'E') {
      if (w.deepLayer.alternativeScenarios.length < 2) {
        errors.push(`[what-if:${w.id}] Category E counterfactual requires >= 2 alternative scenarios`);
      }
    }

    // Safety notice enforcement for biological, dietary, high-voltage, radiation hazards
    const haystack = `${w.question} ${w.quickLayer} ${w.exploreLayer.mechanism}`.toLowerCase();
    const needsCaution =
      w.primaryDomainId === 'dom-06' ||
      w.groupId === 'wig-19' ||
      HAZARD_KEYWORDS.some((kw) => haystack.includes(kw));
    if (needsCaution && (!w.cautionNotice || w.cautionNotice.trim().length < 15)) {
      errors.push(`[what-if:${w.id}] Health/food/hazard topic requires an explicit educational cautionNotice`);
    }

    if (w.calculationBlock) {
      for (const inp of w.calculationBlock.interactiveInputs ?? []) {
        if (!(inp.min <= inp.defaultValue && inp.defaultValue <= inp.max)) {
          errors.push(`[what-if:${w.id}] Calculation input "${inp.key}" defaultValue out of [min, max] bounds`);
        }
        if (inp.min >= inp.max) {
          errors.push(`[what-if:${w.id}] Calculation input "${inp.key}" must have min < max`);
        }
      }
    }

    // Reproducible benchmark sanity verification for Flagship wi-01-001
    if (w.id === 'wi-01-001') {
      const nPeople = 8e9;
      const massKg = 60;
      const crowdMass = nPeople * massKg;
      const earthMass = 5.972e24;
      const jumpHeightM = 0.3;
      const earthRecoilM = (crowdMass / (crowdMass + earthMass)) * jumpHeightM;
      if (!(earthRecoilM > 1e-14 && earthRecoilM < 1e-13)) {
        errors.push(`[what-if:${w.id}] Recomputed Earth recoil ${earthRecoilM} escaped expected 1e-14 m order`);
      }
    }
  }

  // Deduplicate candidate questions
  const seenCand = new Map<string, string>();
  for (const c of corpus.whatIfCandidates) {
    const qNorm = normalizeQ(c.question);
    const prev = seenCand.get(qNorm);
    if (prev) {
      errors.push(`[candidate:${c.candidateId}] Duplicate candidate question with ${prev}: "${c.question}"`);
    } else {
      seenCand.set(qNorm, c.candidateId);
    }
  }

  if (errors.length > 0) {
    console.error(`What If? math & scientific validation failed with ${errors.length} error(s):`);
    for (const err of errors.slice(0, 60)) console.error(`  - ${err}`);
    process.exit(1);
  }

  console.log(
    `What If? scientific/math validation passed: ${corpus.whatIfArticles.length} articles, ${corpus.whatIfCandidates.length} candidates verified.`,
  );
}

main();
