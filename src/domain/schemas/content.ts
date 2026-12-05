import { z } from 'zod';
import {
  ClaimVerificationStatusSchema,
  DifficultyLevelSchema,
  EpistemicStatusSchema,
  LicenseTypeSchema,
} from './taxonomy.ts';

export const SourceRecordSchema = z.object({
  sourceId: z.string().min(3),
  title: z.string().min(3),
  organization: z.string().min(2),
  author: z.string().optional(),
  url: z.string().url(),
  doi: z.string().optional(),
  publishedDate: z.string().min(4),
  checkedDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  category: z.enum([
    'astronomy_space',
    'physics_chemistry',
    'biology_medicine',
    'psychology_cognitive',
    'earth_environment',
    'history_culture',
    'economics_social',
    'philosophy_math_tech',
  ]),
  studyType: z.enum([
    'official_agency',
    'peer_reviewed_review',
    'meta_analysis',
    'primary_study',
    'open_textbook',
    'encyclopedia_academic',
    'technical_spec',
    'museum_archive',
    'statistical_agency',
  ]),
  licenseSummary: z.string().min(2),
  reliabilityTier: z.enum(['tier1_primary', 'tier2_institutional', 'tier3_secondary_verified']),
});

export const ClaimRecordSchema = z.object({
  claimId: z.string().min(3),
  lessonId: z.string().min(3),
  statement: z.string().min(10),
  sourceId: z.string().min(3),
  locator: z.string().min(2),
  scope: z.string().min(3),
  dataYear: z.string().optional(),
  verificationStatus: ClaimVerificationStatusSchema,
  checkedDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  limitationNote: z.string().min(4),
});

export const LicenseRecordSchema = z.object({
  licenseId: z.string().min(2),
  name: z.string().min(2),
  type: LicenseTypeSchema,
  url: z.string().url(),
  commercialAllowed: z.boolean(),
  attributionRequired: z.boolean(),
  shareAlikeRequired: z.boolean(),
  notes: z.string().min(4),
});

export const AssetRecordSchema = z.object({
  assetId: z.string().min(3),
  localPath: z.string().startsWith('/media/'),
  sourceUrl: z.string().url(),
  originalUrl: z.string().url(),
  title: z.string().min(3),
  creator: z.string().min(2),
  license: LicenseTypeSchema,
  licenseUrl: z.string().url(),
  attribution: z.string().min(2),
  commercialReuseStatus: z.enum(['allowed', 'allowed_with_attribution', 'allowed_share_alike', 'excluded_nc']),
  modificationInfo: z.string().min(2),
  mediaKind: z.enum([
    'photograph',
    'diagram_svg',
    'diagram_raster',
    'chart_svg',
    'comic_svg',
    'infographic_svg',
    'historical_artifact',
    'astronomical',
    'microscopy',
    'anatomical',
    'map_graphic',
  ]),
  originScope: z.enum(['core', 'what_if']).optional(),
  isAiIllustration: z.boolean().default(false),
  dimensions: z.object({
    width: z.number().int().positive(),
    height: z.number().int().positive(),
  }),
  fileSizeBytes: z.number().int().positive(),
  sha256: z.string().regex(/^[a-f0-9]{64}$/),
  perceptualHash: z.string().min(8),
  altVi: z.string().min(6),
  captionVi: z.string().min(8),
  relatedLessonIds: z.array(z.string()),
  reviewStatus: ClaimVerificationStatusSchema,
  semanticAuditStatus: z.enum(['verified_semantic', 'unverified']).default('unverified'),
  lastVerifiedDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
});

export const VideoRecordSchema = z.object({
  videoId: z.string().regex(/^[A-Za-z0-9_-]{11}$/),
  platform: z.enum(['youtube']),
  canonicalUrl: z.string().url(),
  embedUrl: z.string().url(),
  title: z.string().min(3),
  titleVi: z.string().min(3),
  channel: z.string().min(2),
  durationSeconds: z.number().int().positive().nullable(),
  language: z.enum(['vi', 'en']),
  captionAvailability: z.enum(['verified_captions', 'auto_captions', 'auto_translated', 'none', 'unverified']),
  vietnameseCaptionAvailable: z.boolean(),
  vietnameseSubtitleKind: z
    .enum(['manual_vi', 'auto_vi', 'auto_translate_only', 'none', 'unverified'])
    .default('unverified'),
  verificationScope: z
    .enum(['oembed_and_caption_tracks', 'curated_summary_checked'])
    .default('oembed_and_caption_tracks'),
  publishDate: z.string().nullable(),
  domainId: z.string().regex(/^dom-[0-9]{2}$/),
  relatedTopics: z.array(z.string()).min(1),
  learningObjectives: z.array(z.string()).min(1),
  whyWatch: z.string().min(12),
  summaryVi: z.string().optional(),
  backgroundVi: z.string().optional(),
  glossaryVi: z
    .array(
      z.object({
        term: z.string().min(1),
        meaningVi: z.string().min(3),
      }),
    )
    .default([]),
  keyConcepts: z.array(z.string()).min(1),
  verifiedKeyTakeaways: z.array(z.string()).min(1),
  verifiedTimestamps: z.array(z.object({ time: z.string(), label: z.string() })).default([]),
  relatedLessonIds: z.array(z.string()).default([]),
  relatedSimulationId: z.string().optional(),
  lastCheckedDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  availabilityStatus: z.enum(['available', 'unavailable']),
  embedStatus: z.enum(['embeddable', 'external_only']),
  originScope: z.enum(['core', 'what_if']).optional(),
  licenseTerms: z.string().min(4),
  difficulty: DifficultyLevelSchema,
});

export const FormulaBlockSchema = z.object({
  id: z.string().min(2),
  title: z.string().min(3),
  latex: z.string().min(1),
  meaning: z.string().min(10),
  variables: z.array(
    z.object({
      symbol: z.string().min(1),
      name: z.string().min(2),
      unit: z.string().min(1),
    }),
  ),
  conditions: z.string().min(5),
  workedExample: z.string().min(10),
  limits: z.string().min(5),
});

export const LessonSchema = z.object({
  schemaVersion: z.literal('1.0.0'),
  id: z.string().min(4),
  slug: z.string().min(3),
  title: z.string().min(4),
  domainId: z.string().regex(/^dom-[0-9]{2}$/),
  branchId: z.string().regex(/^br-[0-9]{2}-[0-9]{2}$/),
  conceptIds: z.array(z.string()).min(1),
  difficulty: DifficultyLevelSchema,
  readingMinutesQuick: z.number().int().min(1).max(3),
  readingMinutesExplore: z.number().int().min(3).max(12),
  readingMinutesDeep: z.number().int().min(5).max(30),
  epistemicStatus: EpistemicStatusSchema,
  verificationStatus: ClaimVerificationStatusSchema,
  isDeepDive: z.boolean().default(false),
  linkedDeepDiveId: z.string().optional(),
  aliases: z.array(z.string()).default([]),
  tags: z.array(z.string()).min(2),
  heroAssetId: z.string().min(3),
  visualAssetIds: z.array(z.string()).min(1),
  videoIds: z.array(z.string()).default([]),
  simulationId: z.string().optional(),
  prerequisiteLessonIds: z.array(z.string()).default([]),
  relatedLessonIds: z.array(z.string()).min(1),
  quickSummary: z.string().min(60),
  exploreSections: z.object({
    context: z.string().min(30),
    explanation: z.string().min(60),
    everydayExample: z.string().min(30),
    mechanism: z.string().min(40),
    commonMisconceptions: z.array(z.string()).min(1),
    realWorldApplications: z.array(z.string()).min(1),
  }),
  deepLayer: z.object({
    foundationalConcepts: z.string().min(30),
    detailedMechanism: z.string().min(50),
    empiricalData: z.string().min(25),
    keyExperimentsOrMethods: z.string().min(25),
    scholarlyPerspectives: z.string().min(20),
    limitsAndOpenQuestions: z.string().min(25),
  }),
  deepeningTools: z.object({
    simplerExplanation: z.string().min(30),
    everydayAnalogy: z.string().min(30),
    whyTrueEvidence: z.string().min(30),
    furtherReadingNotes: z.array(z.string()).min(1),
  }),
  formulas: z.array(FormulaBlockSchema).default([]),
  claimIds: z.array(z.string()).min(1),
  sourceIds: z.array(z.string()).min(1),
  cautionNotice: z.string().optional(),
  lastReviewedDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
});

export type SourceRecord = z.infer<typeof SourceRecordSchema>;
export type ClaimRecord = z.infer<typeof ClaimRecordSchema>;
export type LicenseRecord = z.infer<typeof LicenseRecordSchema>;
export type AssetRecord = z.infer<typeof AssetRecordSchema>;
export type VideoRecord = z.infer<typeof VideoRecordSchema>;
export type FormulaBlock = z.infer<typeof FormulaBlockSchema>;
export type Lesson = z.infer<typeof LessonSchema>;
