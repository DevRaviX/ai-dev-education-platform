import { Router, Request, Response } from 'express';
import { getDashboardStats, recordEvent } from '../../services/analytics/analyticsService';

const router = Router();

/**
 * GET /api/analytics/dashboard
 * Returns aggregated platform analytics.
 */
router.get('/dashboard', async (_req: Request, res: Response) => {
  try {
    const stats = await getDashboardStats();
    res.json(stats);
  } catch (err: any) {
    res.status(500).json({ error: 'Failed to get analytics', message: err.message });
  }
});

/**
 * POST /api/analytics/event
 * Records an analytics event from the frontend.
 */
router.post('/event', async (req: Request, res: Response) => {
  try {
    const { eventType, userId, lessonId, value, meta } = req.body;
    if (!eventType) {
      res.status(400).json({ error: 'eventType is required' });
      return;
    }
    await recordEvent(eventType, { userId, lessonId, value, meta });
    res.json({ success: true });
  } catch (err: any) {
    res.status(500).json({ error: 'Failed to record event', message: err.message });
  }
});

export default router;
