import { Router } from 'express';
import { verifyToken } from '../../middleware/auth';
import lessonController from '../controllers/lessonController';

const router = Router();

// Public routes
router.get('/', lessonController.getLessons);
router.get('/:id', lessonController.getLessonById); // FIX: was calling getLessons before

// Protected routes
router.post('/', verifyToken, lessonController.createLesson);
router.put('/:id', verifyToken, lessonController.updateLesson);
router.delete('/:id', verifyToken, lessonController.deleteLesson);

export default router;