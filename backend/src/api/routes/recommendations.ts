import { Router, Request, Response } from 'express';
import { getRecommendations } from '../../services/recommendation/recommendationEngine';

const router = Router();

/**
 * GET /api/recommendations/:userId
 * Returns personalized lesson recommendations for a user.
 */
router.get('/:userId', async (req: Request, res: Response) => {
  try {
    const { userId } = req.params;
    const limit = Number(req.query.limit) || 6;
    const recommendations = await getRecommendations(userId, limit);
    res.json({ recommendations });
  } catch (err: any) {
    res.status(500).json({ error: 'Failed to get recommendations', message: err.message });
  }
});

export default router;
