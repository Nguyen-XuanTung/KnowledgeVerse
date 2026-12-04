import { z } from 'zod';

export const MasteryStageSchema = z.enum([
  'unread',
  'read',
  'recognized',
  'understood',
  'retained',
  'applied',
]);

export const LessonProgressSchema = z.object({
  lessonId: z.string().min(3),
  stage: MasteryStageSchema,
  lastLayer: z.enum(['quick', 'explore', 'deep']),
  scrollRatio: z.number().min(0).max(1),
  readCompleted: z.boolean(),
  updatedAt: z.string(),
});

export const SrsCardStateSchema = z.object({
  questionId: z.string().min(3),
  lessonId: z.string().min(3),
  conceptId: z.string().min(3),
  easeFactor: z.number().min(1.3).max(3.5),
  intervalDays: z.number().min(0),
  repetitions: z.number().int().min(0),
  nextReviewAt: z.string(),
  lastReviewedAt: z.string(),
  lastCorrect: z.boolean(),
});

export const UserNoteSchema = z.object({
  id: z.string().min(3),
  lessonId: z.string().min(3),
  highlightText: z.string().optional(),
  noteText: z.string().min(1).max(4000),
  createdAt: z.string(),
  updatedAt: z.string(),
});

export const UserCollectionSchema = z.object({
  id: z.string().min(2),
  title: z.string().min(2).max(100),
  isDefault: z.boolean().default(false),
  lessonIds: z.array(z.string()),
  videoIds: z.array(z.string()).default([]),
  questionIds: z.array(z.string()).default([]),
  updatedAt: z.string(),
});

export const UserPreferencesSchema = z.object({
  theme: z.enum(['system', 'light', 'dark']),
  fontSize: z.enum(['sm', 'md', 'lg', 'xl']),
  srsEnabled: z.boolean(),
  dailyMinutes: z.union([
    z.literal(3),
    z.literal(5),
    z.literal(10),
    z.literal(15),
    z.literal(30),
    z.literal(60),
  ]),
  preferredDomainIds: z.array(z.string()),
  mutedTopicIds: z.array(z.string()),
  boostedTopicIds: z.array(z.string()),
  updatedAt: z.string(),
});

export const UserBackupBundleSchema = z.object({
  backupVersion: z.literal('1.0.0'),
  exportedAt: z.string(),
  preferences: UserPreferencesSchema,
  progress: z.array(LessonProgressSchema),
  srsCards: z.array(SrsCardStateSchema),
  notes: z.array(UserNoteSchema),
  collections: z.array(UserCollectionSchema),
  bookmarks: z.array(z.object({ id: z.string(), kind: z.enum(['lesson', 'video', 'question']), updatedAt: z.string() })),
  watchLaterVideoIds: z.array(z.string()),
  watchedVideoIds: z.array(z.string()),
});

export type MasteryStage = z.infer<typeof MasteryStageSchema>;
export type LessonProgress = z.infer<typeof LessonProgressSchema>;
export type SrsCardState = z.infer<typeof SrsCardStateSchema>;
export type UserNote = z.infer<typeof UserNoteSchema>;
export type UserCollection = z.infer<typeof UserCollectionSchema>;
export type UserPreferences = z.infer<typeof UserPreferencesSchema>;
export type UserBackupBundle = z.infer<typeof UserBackupBundleSchema>;
