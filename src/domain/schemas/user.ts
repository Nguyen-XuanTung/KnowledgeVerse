import { z } from 'zod';

export const MasteryStageSchema = z.enum([
  'unread',
  'read',
  'recognized',
  'understood',
  'retained',
  'applied',
]);

export const ContentItemTypeSchema = z.enum([
  'story',
  'anthology',
  'lesson',
  'deep_dive',
  'what_if',
  'myth',
  'big_question',
]);

export const ReadingStatusSchema = z.enum(['unread', 'in_progress', 'read']);

export const LessonProgressSchema = z.object({
  lessonId: z.string().min(3).max(120),
  contentType: ContentItemTypeSchema.optional(),
  readingStatus: ReadingStatusSchema.optional(),
  statusOrigin: z.enum(['auto', 'manual']).optional(),
  manualStatusAt: z.string().max(40).optional(),
  stage: MasteryStageSchema,
  lastLayer: z.enum(['quick', 'explore', 'deep']),
  completedLayers: z.array(z.enum(['quick', 'explore', 'deep'])).max(3).optional(),
  scrollRatio: z.number().min(0).max(1),
  readCompleted: z.boolean(),
  readAgain: z.boolean().optional(),
  favorite: z.boolean().optional(),
  firstOpenedAt: z.string().max(40).optional(),
  lastOpenedAt: z.string().max(40).optional(),
  completedAt: z.string().max(40).optional(),
  activeSeconds: z.number().min(0).max(864000).optional(),
  revisitCount: z.number().int().min(0).max(10000).optional(),
  contentRevision: z.string().max(40).optional(),
  updatedAt: z.string().max(40),
});

export const SrsCardStateSchema = z.object({
  questionId: z.string().min(3).max(100),
  lessonId: z.string().min(3).max(100),
  conceptId: z.string().min(3).max(100),
  easeFactor: z.number().min(1.3).max(3.5),
  intervalDays: z.number().min(0).max(36500),
  repetitions: z.number().int().min(0).max(10000),
  nextReviewAt: z.string().max(40),
  lastReviewedAt: z.string().max(40),
  lastCorrect: z.boolean(),
});

export const UserNoteSchema = z.object({
  id: z.string().min(3).max(120),
  lessonId: z.string().min(3).max(100),
  highlightText: z.string().max(1000).optional(),
  noteText: z.string().min(1).max(4000),
  createdAt: z.string().max(40),
  updatedAt: z.string().max(40),
});

export const UserCollectionSchema = z.object({
  id: z.string().min(2).max(120),
  title: z.string().min(2).max(100),
  isDefault: z.boolean().default(false),
  lessonIds: z.array(z.string().max(100)).max(2000),
  videoIds: z.array(z.string().max(40)).max(2000).default([]),
  questionIds: z.array(z.string().max(100)).max(2000).default([]),
  updatedAt: z.string().max(40),
});

export const BookmarkEntrySchema = z.object({
  id: z.string().min(2).max(120),
  kind: z.enum(['story', 'anthology', 'lesson', 'what_if', 'video', 'question', 'myth', 'big_question']),
  updatedAt: z.string().max(40),
});

export const AudioStateEntrySchema = z.object({
  storyId: z.string().min(3).max(120),
  chunkIndex: z.number().int().min(0).max(5000),
  totalChunks: z.number().int().min(1).max(5000),
  rate: z.number().min(0.6).max(2.5),
  updatedAt: z.string().max(40),
});

export const VideoStateEntrySchema = z.object({
  videoId: z.string().min(5).max(40),
  watchLater: z.boolean(),
  watched: z.boolean(),
  updatedAt: z.string().max(40),
});

export const QuizAttemptEntrySchema = z.object({
  id: z.string().min(2).max(160),
  questionId: z.string().min(2).max(120),
  lessonId: z.string().min(2).max(120),
  isCorrect: z.boolean(),
  skillTested: z.string().max(80),
  answeredAt: z.string().max(40),
});

export const UserPreferencesSchema = z.object({
  theme: z.enum(['system', 'light', 'paper', 'dark']),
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
  preferredDomainIds: z.array(z.string().max(24)).max(48),
  mutedTopicIds: z.array(z.string().max(100)).max(1000),
  boostedTopicIds: z.array(z.string().max(100)).max(1000),
  autoMarkRead: z.boolean().optional(),
  readerSurface: z.enum(['default', 'sepia']).optional(),
  readerWidth: z.enum(['standard', 'wide']).optional(),
  readerFontFamily: z.enum(['editorial_serif', 'book_serif', 'sans']).optional(),
  readerLineHeight: z.enum(['compact', 'comfortable', 'airy']).optional(),
  audioRate: z.number().min(0.7).max(2.0).optional(),
  zenMode: z.boolean().optional(),
  randomFilterMode: z.string().max(40).optional(),
  allowRevisitRead: z.boolean().optional(),
  hideReadingStats: z.boolean().optional(),
  updatedAt: z.string().max(40),
});

export const UserBackupBundleSchema = z.object({
  backupVersion: z.enum(['1.0.0', '1.1.0', '2.0.0']),
  exportedAt: z.string().max(40),
  preferences: UserPreferencesSchema,
  progress: z.array(LessonProgressSchema).max(10000),
  srsCards: z.array(SrsCardStateSchema).max(30000),
  notes: z.array(UserNoteSchema).max(10000),
  collections: z.array(UserCollectionSchema).max(500),
  bookmarks: z.array(BookmarkEntrySchema).max(10000),
  watchLaterVideoIds: z.array(z.string().max(40)).max(5000),
  watchedVideoIds: z.array(z.string().max(40)).max(5000),
  quizAttempts: z.array(QuizAttemptEntrySchema).max(50000).default([]),
  audioStates: z.array(AudioStateEntrySchema).max(5000).default([]),
});

export type AudioStateEntry = z.infer<typeof AudioStateEntrySchema>;

export type MasteryStage = z.infer<typeof MasteryStageSchema>;
export type QuizAttemptEntry = z.infer<typeof QuizAttemptEntrySchema>;
export type LessonProgress = z.infer<typeof LessonProgressSchema>;
export type SrsCardState = z.infer<typeof SrsCardStateSchema>;
export type UserNote = z.infer<typeof UserNoteSchema>;
export type UserCollection = z.infer<typeof UserCollectionSchema>;
export type UserPreferences = z.infer<typeof UserPreferencesSchema>;
export type UserBackupBundle = z.infer<typeof UserBackupBundleSchema>;
