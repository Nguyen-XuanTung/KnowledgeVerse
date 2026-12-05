import { z } from 'zod';
import {
  ClaimVerificationStatusSchema,
  DifficultyLevelSchema,
  EpistemicStatusSchema,
} from './taxonomy.ts';

export const FeasibilityCategorySchema = z.enum(['A', 'B', 'C', 'D', 'E']);

export const WhatIfGroupSchema = z.object({
  id: z.string().regex(/^wig-(0[1-9]|[12][0-9]|30)$/),
  order: z.number().int().min(1).max(30),
  slug: z.string().min(3),
  title: z.string().min(3),
  summary: z.string().min(15),
  primaryDomainId: z.string().regex(/^dom-[0-9]{2}$/),
  secondaryDomainIds: z.array(z.string().regex(/^dom-[0-9]{2}$/)).default([]),
  iconName: z.string().min(2),
  seedExamples: z.array(z.string().min(6)).min(5),
});

export const WhatIfParameterSchema = z.object({
  name: z.string().min(2),
  symbol: z.string().optional(),
  value: z.string().min(1),
  unit: z.string().min(1),
  basis: z.enum(['measured', 'statistical', 'assumed', 'derived']),
  uncertainty: z.string().optional(),
  sourceId: z.string().optional(),
});

export const CalculationStepSchema = z.object({
  label: z.string().min(3),
  expression: z.string().min(2),
  result: z.string().min(1),
  note: z.string().optional(),
});

export const CalculationInputSchema = z.object({
  key: z.string().min(2),
  label: z.string().min(2),
  min: z.number(),
  max: z.number(),
  step: z.number().positive(),
  defaultValue: z.number(),
  unit: z.string().default(''),
});

export const CalculationSpecSchema = z.object({
  id: z.string().min(3),
  title: z.string().min(4),
  modelType: z.enum([
    'fermi',
    'newtonian',
    'thermodynamic',
    'scaling',
    'probabilistic',
    'counterfactual_bounds',
  ]),
  formulaLatex: z.string().optional(),
  steps: z.array(CalculationStepSchema).min(2),
  interactiveInputs: z.array(CalculationInputSchema).optional(),
  computePreset: z.string().optional(),
  outputLabel: z.string().optional(),
  outputUnit: z.string().optional(),
  uncertaintyRange: z.string().min(6),
  independentCheck: z.string().min(10),
});

export const WhatIfKnowledgeLinkSchema = z.object({
  lessonId: z.string().min(4),
  relation: z.enum([
    'prerequisite_foundation',
    'explains_mechanism',
    'applies_principle',
    'contrasts_case',
    'analogous_hypothesis',
  ]),
  noteVi: z.string().min(8),
});

export const WhatIfArticleSchema = z.object({
  schemaVersion: z.literal('1.0.0'),
  id: z.string().regex(/^wi-[0-9]{2}-[0-9]{3}$/),
  slug: z.string().min(4),
  question: z.string().min(8),
  groupId: z.string().regex(/^wig-(0[1-9]|[12][0-9]|30)$/),
  primaryDomainId: z.string().regex(/^dom-[0-9]{2}$/),
  secondaryDomainIds: z.array(z.string().regex(/^dom-[0-9]{2}$/)).min(1),
  feasibilityCategory: FeasibilityCategorySchema,
  feasibilityLabelVi: z.string().min(6),
  hypothesisSummary: z.string().min(20),
  difficulty: DifficultyLevelSchema,
  readingMinutesQuick: z.number().int().min(1).max(3),
  readingMinutesExplore: z.number().int().min(3).max(12),
  readingMinutesDeep: z.number().int().min(8).max(30),
  epistemicStatus: EpistemicStatusSchema,
  verificationStatus: ClaimVerificationStatusSchema,
  revision: z.string().min(3).default('1.2.0'),
  predictions: z
    .array(
      z.object({
        label: z.string().min(4),
        verdictVi: z.string().min(8),
        isPlausible: z.boolean(),
      }),
    )
    .optional(),
  assumptions: z.object({
    changed: z.array(z.string().min(6)).min(1),
    unchanged: z.array(z.string().min(6)).min(1),
    parameters: z.array(WhatIfParameterSchema).default([]),
  }),
  physicalLaws: z.array(z.string().min(3)).min(1),
  shortAnswer: z.string().min(40),
  quickLayer: z.string().min(60),
  exploreLayer: z.object({
    intuition: z.string().min(40),
    mechanism: z.string().min(60),
    consequences: z.string().min(40),
    surprisingFinding: z.string().optional(),
  }),
  deepLayer: z.object({
    modelAndDerivations: z.string().min(60),
    sensitivityAndEdgeCases: z.string().min(40),
    alternativeScenarios: z.array(z.string().min(12)).min(1),
    limitations: z.string().min(30),
  }),
  calculationBlock: CalculationSpecSchema.optional(),
  heroAssetId: z.string().min(3),
  visualAssetIds: z.array(z.string()).min(1),
  videoIds: z.array(z.string()).default([]),
  simulationId: z.string().optional(),
  knowledgeLinks: z.array(WhatIfKnowledgeLinkSchema).min(2),
  aliases: z.array(z.string()).default([]),
  tags: z.array(z.string()).min(2),
  claimIds: z.array(z.string()).min(1),
  sourceIds: z.array(z.string()).min(1),
  cautionNotice: z.string().optional(),
  lastReviewedDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
});

export const WhatIfCandidateSchema = z.object({
  candidateId: z.string().regex(/^wic-[0-9]{2}-[0-9]{3}$/),
  groupId: z.string().regex(/^wig-(0[1-9]|[12][0-9]|30)$/),
  question: z.string().min(8),
  feasibilityCategory: FeasibilityCategorySchema,
  primaryDomainId: z.string().regex(/^dom-[0-9]{2}$/),
  corePrinciples: z.array(z.string().min(3)).min(2),
  whyInteresting: z.string().min(15),
  status: z.enum(['candidate', 'researching', 'draft', 'published', 'rejected']),
  publishedArticleId: z.string().optional(),
});

export const EditorialCollectionSchema = z.object({
  id: z.string().regex(/^ecol-[a-z0-9-]+$/),
  slug: z.string().min(3),
  title: z.string().min(4),
  subtitle: z.string().min(10),
  selectionCriteria: z.string().min(12),
  category: z.enum([
    'curiosity',
    'earth_space',
    'scale_physics',
    'life_body',
    'tech_society',
    'quick_reads',
    'interactive_labs',
  ]),
  itemIds: z.array(z.string().min(4)).min(3),
  estimatedMinutes: z.number().int().min(3).max(240),
});

export type FeasibilityCategory = z.infer<typeof FeasibilityCategorySchema>;
export type WhatIfGroup = z.infer<typeof WhatIfGroupSchema>;
export type WhatIfParameter = z.infer<typeof WhatIfParameterSchema>;
export type CalculationSpec = z.infer<typeof CalculationSpecSchema>;
export type WhatIfKnowledgeLink = z.infer<typeof WhatIfKnowledgeLinkSchema>;
export type WhatIfArticle = z.infer<typeof WhatIfArticleSchema>;
export type WhatIfCandidate = z.infer<typeof WhatIfCandidateSchema>;
export type EditorialCollection = z.infer<typeof EditorialCollectionSchema>;
