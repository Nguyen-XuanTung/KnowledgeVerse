import type { MasteryStage, QuizQuestion, SrsCardState } from '../schemas/index.ts';

export function gradeQuizAnswer(question: QuizQuestion, userAnswer: string): boolean {
  const norm = (s: string) => s.trim().toLowerCase();
  if (question.format === 'fill_blank' && question.acceptedAnswers && question.acceptedAnswers.length > 0) {
    return question.acceptedAnswers.some((ans) => norm(ans) === norm(userAnswer));
  }
  return norm(question.correctAnswer) === norm(userAnswer);
}

export function updateSrsCard(
  existing: SrsCardState | undefined,
  params: {
    questionId: string;
    lessonId: string;
    conceptId: string;
    isCorrect: boolean;
    confidenceQuality?: 1 | 2 | 3 | 4 | 5;
    nowIso: string;
  },
): SrsCardState {
  const quality = params.confidenceQuality ?? (params.isCorrect ? 4 : 2);
  const prevEase = existing?.easeFactor ?? 2.5;
  const prevReps = existing?.repetitions ?? 0;
  const prevInterval = existing?.intervalDays ?? 0;

  let repetitions = prevReps;
  let intervalDays = prevInterval;

  if (!params.isCorrect || quality < 3) {
    repetitions = 0;
    intervalDays = 1;
  } else {
    if (repetitions === 0) intervalDays = 1;
    else if (repetitions === 1) intervalDays = 6;
    else intervalDays = Math.round(prevInterval * prevEase);
    repetitions += 1;
  }

  const nextEase = Math.max(
    1.3,
    Math.min(3.0, Number((prevEase + (0.1 - (5 - quality) * (0.08 + (5 - quality) * 0.02))).toFixed(2))),
  );

  const nowMs = Date.parse(params.nowIso);
  const nextReviewAt = new Date(nowMs + intervalDays * 86400 * 1000).toISOString();

  return {
    questionId: params.questionId,
    lessonId: params.lessonId,
    conceptId: params.conceptId,
    easeFactor: nextEase,
    intervalDays,
    repetitions,
    nextReviewAt,
    lastReviewedAt: params.nowIso,
    lastCorrect: params.isCorrect,
  };
}

export function computeMasteryStage(params: {
  readCompleted: boolean;
  quizAttempts: Array<{ isCorrect: boolean; skillTested: string; daysSinceFirstSeen: number }>;
}): MasteryStage {
  if (!params.readCompleted && params.quizAttempts.length === 0) return 'unread';
  if (params.quizAttempts.length === 0) return 'read';

  const correct = params.quizAttempts.filter((a) => a.isCorrect);
  if (correct.length === 0) return 'read';

  const hasApplied = correct.some((a) => a.skillTested === 'application' || a.skillTested === 'critique');
  const hasRetained = correct.some((a) => a.daysSinceFirstSeen >= 3);
  const hasMechanism = correct.some((a) => a.skillTested === 'mechanism' || a.skillTested === 'interpretation');

  if (hasApplied && hasRetained) return 'applied';
  if (hasRetained) return 'retained';
  if (hasMechanism || correct.length >= 2) return 'understood';
  return 'recognized';
}

export function getDueSrsCards(cards: SrsCardState[], nowIso: string, maxPerDay = 20): SrsCardState[] {
  const nowMs = Date.parse(nowIso);
  return cards
    .filter((c) => Date.parse(c.nextReviewAt) <= nowMs)
    .sort((a, b) => Date.parse(a.nextReviewAt) - Date.parse(b.nextReviewAt))
    .slice(0, maxPerDay);
}
