import { z } from 'zod';
import { ClaimVerificationStatusSchema, DifficultyLevelSchema, EpistemicStatusSchema } from './taxonomy.ts';

export const QuizFormatSchema = z.enum([
  'multiple_choice',
  'true_false',
  'matching',
  'fill_blank',
  'ordering',
  'chart_reading',
  'map_reading',
  'image_identification',
  'simulation_prediction',
  'phenomenon_explanation',
  'application',
]);

export const QuizQuestionSchema = z.object({
  id: z.string().min(3),
  domainId: z.string().regex(/^dom-[0-9]{2}$/),
  lessonId: z.string().min(3),
  conceptId: z.string().min(3),
  format: QuizFormatSchema,
  difficulty: DifficultyLevelSchema,
  skillTested: z.enum(['recognition', 'mechanism', 'application', 'interpretation', 'critique']),
  prompt: z.string().min(8),
  options: z.array(z.string()).optional(),
  pairs: z.array(z.object({ left: z.string(), right: z.string() })).optional(),
  orderedItems: z.array(z.string()).optional(),
  acceptedAnswers: z.array(z.string()).optional(),
  correctAnswer: z.string().min(1),
  explanation: z.string().min(12),
  keyTakeawayVi: z.string().min(8).optional(),
  exampleVi: z.string().min(8).optional(),
  distractorRationales: z.record(z.string(), z.string()).default({}),
  sourceId: z.string().min(3),
  assetId: z.string().optional(),
  simulationId: z.string().optional(),
});

export const MythFactSchema = z.object({
  id: z.string().min(3),
  domainId: z.string().regex(/^dom-[0-9]{2}$/),
  claim: z.string().min(8),
  shortVerdict: z.enum(['Sai', 'Sai một phần', 'Chưa có đồng thuận', 'Đúng trong điều kiện giới hạn']),
  whatIsTrue: z.string().optional(),
  whatIsFalse: z.string().min(10),
  whyMisconceptionExists: z.string().min(10),
  evidence: z.string().min(15),
  accurateUnderstanding: z.string().min(15),
  sourceIds: z.array(z.string()).min(1),
  relatedLessonIds: z.array(z.string()).min(1),
  verificationStatus: ClaimVerificationStatusSchema,
});

export const BigQuestionSchema = z.object({
  id: z.string().min(3),
  question: z.string().min(8),
  domainIds: z.array(z.string()).min(1),
  knownConsensus: z.string().min(20),
  unknowns: z.string().min(20),
  hypotheses: z.array(
    z.object({
      name: z.string().min(3),
      summary: z.string().min(15),
      supportLevel: z.enum(['strong_partial_evidence', 'speculative_model', 'philosophical_framework', 'active_debate']),
    }),
  ).min(2),
  evidence: z.string().min(15),
  limitations: z.string().min(15),
  relatedFieldIds: z.array(z.string()).min(1),
  sourceIds: z.array(z.string()).min(1),
  relatedLessonIds: z.array(z.string()).min(1),
  epistemicStatus: EpistemicStatusSchema,
});

export const TimelinePrecisionSchema = z.enum(['exact_year', 'year_range', 'century', 'geological_ma', 'cosmological_ga', 'approximate']);

export const TimelineEventSchema = z.object({
  id: z.string().min(3),
  title: z.string().min(3),
  yearNumeric: z.number(),
  displayDate: z.string().min(2),
  precision: TimelinePrecisionSchema,
  location: z.string().min(2),
  context: z.string().min(12),
  summary: z.string().min(15),
  impact: z.string().min(12),
  sourceId: z.string().min(3),
  assetId: z.string().optional(),
  lessonId: z.string().optional(),
});

export const TimelineSchema = z.object({
  id: z.string().min(3),
  title: z.string().min(4),
  domainId: z.string().regex(/^dom-[0-9]{2}$/),
  eraLabel: z.string().min(3),
  scaleType: z.enum(['cosmological', 'geological', 'historical', 'modern']),
  description: z.string().min(12),
  events: z.array(TimelineEventSchema).min(4),
});

export const ThematicMapSchema = z.object({
  id: z.string().min(3),
  title: z.string().min(4),
  domainId: z.string().regex(/^dom-[0-9]{2}$/),
  category: z.enum(['physical', 'climate', 'history', 'civilization', 'economy', 'vietnam', 'ecology', 'culture']),
  geoJsonFile: z.string().min(4),
  center: z.tuple([z.number(), z.number()]),
  zoomLevel: z.number().min(1).max(12),
  historicalDisclaimer: z.string().optional(),
  sovereigntyVerified: z.boolean(),
  description: z.string().min(15),
  sourceId: z.string().min(3),
  relatedLessonIds: z.array(z.string()).min(1),
  layers: z.array(
    z.object({
      id: z.string(),
      label: z.string(),
      color: z.string(),
      description: z.string(),
    }),
  ).min(1),
  markers: z.array(
    z.object({
      id: z.string(),
      name: z.string(),
      lat: z.number().min(-90).max(90),
      lon: z.number().min(-180).max(180),
      detail: z.string().min(8),
      lessonId: z.string().optional(),
      /** Slug of a published v2 story set at this place; validate-v2 checks it. */
      storySlug: z.string().regex(/^[a-z0-9-]{3,120}$/).optional(),
    }),
  ).min(2),
});

export type QuizFormat = z.infer<typeof QuizFormatSchema>;
export type QuizQuestion = z.infer<typeof QuizQuestionSchema>;
export type MythFact = z.infer<typeof MythFactSchema>;
export type BigQuestion = z.infer<typeof BigQuestionSchema>;
export type TimelinePrecision = z.infer<typeof TimelinePrecisionSchema>;
export type TimelineEvent = z.infer<typeof TimelineEventSchema>;
export type Timeline = z.infer<typeof TimelineSchema>;
export type ThematicMap = z.infer<typeof ThematicMapSchema>;
