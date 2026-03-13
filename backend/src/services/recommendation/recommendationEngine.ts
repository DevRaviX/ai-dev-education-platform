import Lesson, { ILesson } from '../../models/Lesson';
import mongoose from 'mongoose';

export interface RecommendedLesson {
  lesson: ILesson;
  reason: string;
  score: number;
}

/**
 * Recommendation Engine
 *
 * Strategy:
 * 1. Find lessons the user has completed
 * 2. Identify their categories and difficulty level
 * 3. Suggest next lessons: same category, one step harder → or new categories
 */
export const getRecommendations = async (
  userId: string,
  limit = 6
): Promise<RecommendedLesson[]> => {
  const Progress = mongoose.model('Progress');

  // Get completed lessons
  const completedProgress = await Progress.find({
    userId,
    completionStatus: true,
  }).populate('lessonId');

  const completedLessonIds: string[] = completedProgress
    .map((p: any) => p.lessonId?._id?.toString())
    .filter(Boolean);

  const completedLessons: ILesson[] = completedProgress
    .map((p: any) => p.lessonId)
    .filter(Boolean);

  // Determine user's category distribution
  const categoryCount: Record<string, number> = {};
  const difficulties = { Beginner: 0, Intermediate: 0, Advanced: 0 };

  completedLessons.forEach((l: ILesson) => {
    if (l.category) categoryCount[l.category] = (categoryCount[l.category] || 0) + 1;
    if (l.difficulty) difficulties[l.difficulty]++;
  });

  const topCategory = Object.entries(categoryCount).sort((a, b) => b[1] - a[1])[0]?.[0];

  // Determine target difficulty (step up as user progresses)
  const totalCompleted = completedLessons.length;
  const targetDifficulty: ILesson['difficulty'] =
    totalCompleted >= 10 ? 'Advanced'
    : totalCompleted >= 4 ? 'Intermediate'
    : 'Beginner';

  // Query candidates (exclude already completed)
  const candidates = await Lesson.find({
    _id: { $nin: completedLessonIds },
    ...(topCategory ? { category: topCategory } : {}),
    difficulty: targetDifficulty,
  }).limit(limit * 2);

  // If not enough from top category, fill with other categories
  let results = candidates;
  if (results.length < limit) {
    const extras = await Lesson.find({
      _id: { $nin: [...completedLessonIds, ...results.map(r => r._id.toString())] },
    }).limit(limit - results.length);
    results = [...results, ...extras];
  }

  return results.slice(0, limit).map((lesson) => ({
    lesson,
    reason: topCategory && lesson.category === topCategory
      ? `Continue your ${lesson.category} journey`
      : `Explore ${lesson.category || 'a new topic'}`,
    score: lesson.category === topCategory ? 10 : 5,
  }));
};
