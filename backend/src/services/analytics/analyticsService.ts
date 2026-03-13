import Analytics from '../../models/Analytics';
import { AnalyticsEventType } from '../../models/Analytics';

export const recordEvent = async (
  eventType: AnalyticsEventType,
  options: { userId?: string; lessonId?: string; value?: number; meta?: Record<string, any> }
): Promise<void> => {
  try {
    await Analytics.create({ eventType, ...options });
  } catch (err: any) {
    console.error('[Analytics] Failed to record event:', err.message);
  }
};

export const getDashboardStats = async () => {
  const [
    totalViews,
    totalCompletions,
    avgQuizScore,
    topLessons,
  ] = await Promise.all([
    Analytics.countDocuments({ eventType: 'lesson_view' }),
    Analytics.countDocuments({ eventType: 'lesson_complete' }),
    Analytics.aggregate([
      { $match: { eventType: 'quiz_submit', value: { $exists: true } } },
      { $group: { _id: null, avg: { $avg: '$value' } } },
    ]),
    Analytics.aggregate([
      { $match: { eventType: 'lesson_view' } },
      { $group: { _id: '$lessonId', views: { $sum: 1 } } },
      { $sort: { views: -1 } },
      { $limit: 5 },
    ]),
  ]);

  return {
    totalViews,
    totalCompletions,
    completionRate: totalViews > 0 ? Math.round((totalCompletions / totalViews) * 100) : 0,
    avgQuizScore: Math.round(avgQuizScore[0]?.avg || 0),
    topLessons,
    generatedAt: new Date().toISOString(),
  };
};
