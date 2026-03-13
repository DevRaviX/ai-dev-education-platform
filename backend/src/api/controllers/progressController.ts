import { Request, Response } from 'express';
import Progress from '../../models/Progress';

export class ProgressController {
    async updateProgress(req: Request, res: Response) {
        try {
            const { userId, lessonId, completionStatus, progressPercentage } = req.body;
            const progress = await Progress.findOneAndUpdate(
                { userId, lessonId },
                { completionStatus, progressPercentage, lastUpdated: new Date() },
                { upsert: true, new: true }
            );
            res.json(progress);
        } catch (error) {
            res.status(500).json({ error: 'Failed to update progress' });
        }
    }

    async getProgress(req: Request, res: Response) {
        try {
            const progress = await Progress.find({ userId: req.params.userId }).populate('lessonId');
            res.json(progress);
        } catch (error) {
            res.status(500).json({ error: 'Failed to get progress' });
        }
    }
}