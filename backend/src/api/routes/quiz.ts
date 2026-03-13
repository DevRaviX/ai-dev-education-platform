import { Router } from 'express';
import { QuizController } from '../controllers/quizController';

const router = Router();
const quizController = new QuizController();

// POST /api/quiz/submit
router.post('/submit', quizController.submitQuiz);

export default router;
