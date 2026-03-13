import { Router } from 'express';
import { ProgressController } from '../controllers/progressController';

const router = Router();
const progressController = new ProgressController();

// Route to update user progress
router.put('/', progressController.updateProgress);

// Route to get user progress
router.get('/:userId', progressController.getProgress);

export default router;