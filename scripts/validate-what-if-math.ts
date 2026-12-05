import {
  computeCrowdJumpRecoil,
  computeLorentzGamma,
  evaluateWhatIfPreset,
} from '../src/domain/calculations/whatIfCalculators.ts';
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
      if ((w.calculationBlock.interactiveInputs?.length ?? 0) > 0 && !w.calculationBlock.computePreset) {
        errors.push(`[what-if:${w.id}] CalculationBlock declares interactiveInputs without computePreset`);
      }
      for (const inp of w.calculationBlock.interactiveInputs ?? []) {
        if (!(inp.min <= inp.defaultValue && inp.defaultValue <= inp.max)) {
          errors.push(`[what-if:${w.id}] Calculation input "${inp.key}" defaultValue out of [min, max] bounds`);
        }
        if (inp.min >= inp.max) {
          errors.push(`[what-if:${w.id}] Calculation input "${inp.key}" must have min < max`);
        }
      }
    }

    // Reproducible analytical verification for Flagship wi-01-001 (Crowd Jump Physics)
    if (w.id === 'wi-01-001') {
      const res = computeCrowdJumpRecoil(8, 60, 0.3);
      if (!(res.recoilM > 2.0e-14 && res.recoilM < 2.8e-14)) {
        errors.push(`[what-if:${w.id}] Recomputed Earth recoil ${res.recoilM} escaped expected ~2.41e-14 m`);
      }
      if (!(res.protonDiameterRatio > 13 && res.protonDiameterRatio < 15.5)) {
        errors.push(`[what-if:${w.id}] Proton diameter ratio ${res.protonDiameterRatio} out of expected ~14.2 range`);
      }
      if (!(res.bohrRadiusInvRatio > 2100 && res.bohrRadiusInvRatio < 2300)) {
        errors.push(`[what-if:${w.id}] Bohr radius inverse ratio ${res.bohrRadiusInvRatio} out of expected ~2,200 range`);
      }
    }
  }

  // Analytical verification for computeLorentzGamma across ground-truth cases & bounds
  const gammaCases: Array<[number, number]> = [
    [0, 1],
    [0.6, 1.25],
    [0.8, 1.6666667],
    [0.99, 7.088812],
    [0.9999, 70.712446],
    [0.99999, 223.60736],
  ];
  for (const [b, expected] of gammaCases) {
    const actual = computeLorentzGamma(b);
    if (actual === null || Math.abs(actual - expected) > 1e-4) {
      errors.push(`[calc:relativistic_gamma] beta=${b} expected ${expected}, got ${actual}`);
    }
  }
  for (const badBeta of [-0.1, 1, 1.05]) {
    if (computeLorentzGamma(badBeta) !== null) {
      errors.push(`[calc:relativistic_gamma] beta=${badBeta} must be rejected as null`);
    }
  }

  // Verify interactive calculator reactivity across all 8 presets
  const presetSensitivity: Array<[string, Record<string, number>, Record<string, number>]> = [
    ['crowd_jump_com', { populationB: 4, massKg: 60, heightM: 0.3 }, { populationB: 10, massKg: 60, heightM: 0.3 }],
    ['square_cube_scaling', { scaleFactor: 2 }, { scaleFactor: 6 }],
    ['fermi_water_daily', { populationB: 4, litersPerDay: 2 }, { populationB: 8, litersPerDay: 3 }],
    ['fermi_world_book', { writersB: 2, wordsPerLine: 12, linesPerPage: 38, pagesPerVolume: 400 }, { writersB: 8, wordsPerLine: 12, linesPerPage: 38, pagesPerVolume: 400 }],
    ['tree_capillary_height', { leafWaterPotentialMpa: -1.0, safetyFraction: 0.8 }, { leafWaterPotentialMpa: -2.0, safetyFraction: 0.8 }],
    ['orbital_period_mass', { semiMajorAu: 1, starMassSolar: 1 }, { semiMajorAu: 2, starMassSolar: 1 }],
    ['relativistic_gamma', { beta: 0.6, properHours: 1 }, { beta: 0.99, properHours: 1 }],
    ['earth_rotation_centrifugal', { dayHours: 24 }, { dayHours: 4 }],
  ];
  for (const [preset, lowIn, highIn] of presetSensitivity) {
    const rLow = evaluateWhatIfPreset(preset, lowIn);
    const rHigh = evaluateWhatIfPreset(preset, highIn);
    if (rLow.formattedResult === rHigh.formattedResult || rLow.interpretation === rHigh.interpretation) {
      errors.push(`[calc:${preset}] Result or interpretation did not react cleanly when parameters changed`);
    }
  }

  // Enforce editorial collection diversity (pairwise Jaccard < 0.50)
  for (let i = 0; i < corpus.editorialCollections.length; i++) {
    const cA = corpus.editorialCollections[i]!;
    const sA = new Set(cA.itemIds);
    for (let j = i + 1; j < corpus.editorialCollections.length; j++) {
      const cB = corpus.editorialCollections[j]!;
      let inter = 0;
      for (const id of cB.itemIds) if (sA.has(id)) inter++;
      const jac = inter / (sA.size + cB.itemIds.length - inter);
      if (jac >= 0.5) {
        errors.push(`[collections] Excessive item overlap Jaccard=${jac.toFixed(2)} between ${cA.id} and ${cB.id}`);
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
