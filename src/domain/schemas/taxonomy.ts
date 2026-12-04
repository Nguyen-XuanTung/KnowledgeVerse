import { z } from 'zod';

export const SCHEMA_VERSION = '1.0.0' as const;

export const EpistemicStatusSchema = z.enum([
  'established',
  'bounded_study',
  'simplified_model',
  'hypothesis',
  'academic_perspective',
  'debated',
  'insufficient_evidence',
  'outdated',
]);

export const ClaimVerificationStatusSchema = z.enum([
  'draft',
  'source_checked',
  'cross_checked',
  'automated_reviewed',
  'human_reviewed',
  'needs_update',
  'disputed',
  'withdrawn',
]);

export const DifficultyLevelSchema = z.enum(['discovery', 'mechanism', 'deep']);

export const LicenseTypeSchema = z.enum([
  'public_domain',
  'cc0',
  'cc_by',
  'cc_by_sa',
  'open_software',
  'reference_only',
  'embed_only',
  'non_commercial',
  'no_derivatives',
  'unknown',
]);

export const DomainSchema = z.object({
  id: z.string().regex(/^dom-[0-9]{2}$/),
  slug: z.string().min(2),
  order: z.number().int().min(1).max(24),
  title: z.string().min(2),
  summary: z.string().min(15),
  accentHue: z.string().min(3),
  iconName: z.string().min(2),
  cautionNotice: z.string().optional(),
});

export const BranchSchema = z.object({
  id: z.string().regex(/^br-[0-9]{2}-[0-9]{2}$/),
  domainId: z.string().regex(/^dom-[0-9]{2}$/),
  slug: z.string().min(2),
  title: z.string().min(2),
  learningGoal: z.string().min(10),
  prerequisites: z.array(z.string()),
  conceptIds: z.array(z.string()).min(1),
  relatedDomainIds: z.array(z.string()),
  difficulty: DifficultyLevelSchema,
});

export const RelationTypeSchema = z.enum([
  'prerequisite',
  'part_of',
  'explains',
  'causes',
  'contributes_to',
  'contrasts_with',
  'applies_to',
  'historical_context',
  'related_to',
]);

export const ConceptNodeSchema = z.object({
  id: z.string().min(3),
  title: z.string().min(2),
  domainId: z.string().regex(/^dom-[0-9]{2}$/),
  branchId: z.string().regex(/^br-[0-9]{2}-[0-9]{2}$/),
  summary: z.string().min(10),
  aliases: z.array(z.string()).default([]),
  lessonId: z.string().optional(),
});

export const ConceptEdgeSchema = z.object({
  id: z.string().min(3),
  source: z.string().min(3),
  target: z.string().min(3),
  relation: RelationTypeSchema,
  description: z.string().min(5),
  evidenceBacked: z.boolean().default(true),
});

export const LearningPathSchema = z.object({
  id: z.string().min(3),
  domainId: z.string().regex(/^dom-[0-9]{2}$/),
  title: z.string().min(4),
  description: z.string().min(15),
  estimatedMinutes: z.number().int().min(5),
  difficulty: DifficultyLevelSchema,
  lessonIds: z.array(z.string()).min(2),
  prerequisites: z.array(z.string()).default([]),
});

export type Domain = z.infer<typeof DomainSchema>;
export type Branch = z.infer<typeof BranchSchema>;
export type ConceptNode = z.infer<typeof ConceptNodeSchema>;
export type ConceptEdge = z.infer<typeof ConceptEdgeSchema>;
export type LearningPath = z.infer<typeof LearningPathSchema>;
export type EpistemicStatus = z.infer<typeof EpistemicStatusSchema>;
export type ClaimVerificationStatus = z.infer<typeof ClaimVerificationStatusSchema>;
export type DifficultyLevel = z.infer<typeof DifficultyLevelSchema>;
export type LicenseType = z.infer<typeof LicenseTypeSchema>;
export type RelationType = z.infer<typeof RelationTypeSchema>;
