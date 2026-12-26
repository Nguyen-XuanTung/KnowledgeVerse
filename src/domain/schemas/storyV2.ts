import { z } from 'zod';

export const CATEGORY_IDS_V2 = [
  'neu-nhu',
  'tai-sao-lai-the',
  'the-gioi-van-hanh',
  'the-gioi-da-tung',
  'bo-nao-ky-la',
  'nghe-vo-ly',
  'hieu-sai',
  'chua-co-loi-giai',
  'phat-minh-tinh-co',
  'nghich-ly',
  'tien-bac-cuoc-song',
  'tuong-lai',
  'the-gioi-vo-hinh',
  'sinh-vat-ky-la',
  'vu-tru-ton-tai',
  'binh-thuong-la-thuong',
  'viet-nam-ky-thu',
] as const;

export const CategoryIdV2Schema = z.enum(CATEGORY_IDS_V2);

export const CategoryV2Schema = z.object({
  id: CategoryIdV2Schema,
  order: z.number().int().min(1).max(CATEGORY_IDS_V2.length),
  slug: z.string().min(3),
  title: z.string().min(3),
  shortLabel: z.string().min(2),
  tagline: z.string().min(10),
  description: z.string().min(20),
  accentColor: z.string().regex(/^#[0-9A-Fa-f]{6}$/),
  iconName: z.string().min(2),
  /** Optional shelves inside a large category, in reading order. Every story of the category sits on exactly one. */
  themes: z
    .array(
      z.object({
        id: z.string().regex(/^[a-z0-9-]{3,40}$/),
        title: z.string().min(3).max(60),
        storyIds: z.array(z.string().min(4)).min(1),
      }),
    )
    .optional(),
  /** Optional thematic map whose markers link to this category's stories. */
  mapId: z.string().regex(/^map-[0-9]{2}$/).optional(),
});

export const StoryFormatSchema = z.enum(['quick_read', 'story', 'deep_explore']);

export const StoryBlockSchema = z.discriminatedUnion('type', [
  z.object({
    id: z.string().min(2),
    type: z.literal('paragraph'),
    text: z.string().min(15),
  }),
  z.object({
    id: z.string().min(2),
    type: z.literal('subheading'),
    text: z.string().min(3),
  }),
  z.object({
    id: z.string().min(2),
    type: z.literal('callout'),
    title: z.string().optional(),
    text: z.string().min(15),
  }),
  z.object({
    id: z.string().min(2),
    type: z.literal('figure'),
    assetId: z.string().min(3),
    captionVi: z.string().min(8),
  }),
  z.object({
    id: z.string().min(2),
    type: z.literal('deeper_note'),
    title: z.string().min(4),
    text: z.string().min(20),
    formulaLatex: z.string().optional(),
  }),
  z.object({
    id: z.string().min(2),
    type: z.literal('simulation'),
    simulationId: z.string().min(3),
    captionVi: z.string().min(8),
  }),
  z.object({
    id: z.string().min(2),
    type: z.literal('video'),
    videoId: z.string().regex(/^[A-Za-z0-9_-]{11}$/),
    captionVi: z.string().min(8),
    highlightMoments: z
      .array(
        z.object({
          time: z.string().min(3),
          label: z.string().min(4),
        }),
      )
      .optional(),
  }),
]);

export const StorySourceRefSchema = z.object({
  title: z.string().min(4),
  organization: z.string().min(2),
  year: z.string().min(4).max(12),
  url: z.string().url(),
  claimNote: z.string().min(10),
  sourceType: z.enum(['agency', 'journal', 'book', 'university', 'archive', 'technical_spec']),
});

export const EditorialReviewSchema = z.object({
  accuracyAndFactCheck: z.number().min(0).max(25),
  clarityAndAccessibility: z.number().min(0).max(20),
  topicAppeal: z.number().min(0).max(15),
  storytellingQuality: z.number().min(0).max(15),
  naturalVietnamese: z.number().min(0).max(10),
  originality: z.number().min(0).max(10),
  presentation: z.number().min(0).max(5),
  totalScore: z.number().min(0).max(100),
  evidenceNotes: z.string().min(15),
  factCheckNotes: z.string().min(15),
  checkedDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  reviewerRole: z.string().min(3),
});

export const WhatIfAssumptionsV2Schema = z.object({
  changed: z.array(z.string().min(6)).min(1),
  unchanged: z.array(z.string().min(6)).min(1),
  magnitudeNote: z.string().min(10).optional(),
  limits: z.string().min(12),
});

export const StoryV2Schema = z.object({
  schemaVersion: z.literal('2.0.0').default('2.0.0'),
  id: z.string().regex(/^st-[a-z0-9-]+$/),
  slug: z.string().min(4),
  title: z.string().min(8).max(115),
  dek: z.string().min(20).max(340),
  categoryId: CategoryIdV2Schema,
  topics: z.array(z.string().min(2)).min(1),
  searchTags: z.array(z.string().min(2)).min(2),
  format: StoryFormatSchema,
  edition: z.enum(['2.0', '3.0']).optional(),
  storytellingMode: z
    .enum([
      'journey',
      'historical_scene',
      'everyday_mystery',
      'paradox',
      'scientist_detective',
      'micro_to_macro',
      'deep_time',
      'thought_experiment',
      'system_trace',
    ])
    .optional(),
  readingMinutes: z.number().int().min(1).max(35),
  wordCount: z.number().int().min(100),
  heroAssetId: z.string().min(3).optional(),
  heroCaptionVi: z.string().min(6).optional(),
  blocks: z.array(StoryBlockSchema).min(2),
  whatIfAssumptions: WhatIfAssumptionsV2Schema.optional(),
  epistemicNote: z.string().min(12).optional(),
  sources: z.array(StorySourceRefSchema).min(1),
  relatedStoryIds: z.array(z.string().min(4)).default([]),
  anthologyIds: z.array(z.string().min(4)).default([]),
  legacyOriginId: z.string().min(3).optional(),
  verificationStatus: z.enum(['verified', 'needs_check', 'disputed']),
  editorialStatus: z.enum(['published', 'draft', 'archived']),
  review: EditorialReviewSchema,
  updatedAt: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  version: z.string().min(3).default('2.0.0'),
  audioMeta: z
    .object({
      estimatedMinutes: z.number().min(1).max(45),
      voiceHint: z.string().optional(),
    })
    .optional(),
});

export const AnthologyV2Schema = z.object({
  id: z.string().regex(/^ant-[a-z0-9-]+$/),
  slug: z.string().min(4),
  title: z.string().min(6).max(100),
  subtitle: z.string().min(12).max(240),
  editorialIntro: z.string().min(30),
  edition: z.enum(['2.0', '3.0']).optional(),
  storyIds: z.array(z.string().regex(/^st-[a-z0-9-]+$/)).min(5).max(15),
  chapterTransitions: z.record(z.string(), z.string().min(15)).optional(),
  estimatedMinutes: z.number().int().min(5).max(180),
  heroAssetId: z.string().min(3).optional(),
  accentTone: z.string().regex(/^#[0-9A-Fa-f]{6}$/),
  updatedAt: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
});

export type CategoryIdV2 = z.infer<typeof CategoryIdV2Schema>;
export type CategoryV2 = z.infer<typeof CategoryV2Schema>;
export type StoryFormat = z.infer<typeof StoryFormatSchema>;
export type StoryBlock = z.infer<typeof StoryBlockSchema>;
export type StorySourceRef = z.infer<typeof StorySourceRefSchema>;
export type EditorialReview = z.infer<typeof EditorialReviewSchema>;
export type StoryV2 = z.infer<typeof StoryV2Schema>;
export type AnthologyV2 = z.infer<typeof AnthologyV2Schema>;
