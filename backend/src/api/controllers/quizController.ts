import { Request, Response } from 'express';
import Lesson from '../../models/Lesson';

export class QuizController {
  async submitQuiz(req: Request, res: Response): Promise<void> {
    try {
      const { lessonId, answers } = req.body;
      const userId = req.user?.id;

      if (!lessonId || !answers || !Array.isArray(answers)) {
        res.status(400).json({ error: 'lessonId and answers array are required.' });
        return;
      }

      const lesson = await Lesson.findById(lessonId);
      if (!lesson) {
        res.status(404).json({ error: 'Lesson not found' });
        return;
      }

      // Parse the quiz from the lesson
      let quizData: { questions: string[] } = { questions: [] };
      try {
        quizData = JSON.parse(lesson.quiz || '{}');
      } catch {
        quizData = { questions: [] };
      }

      const totalQuestions = quizData.questions.length;
      const answeredCount = answers.filter((a: string) => a && a.trim().length > 0).length;
      const score = totalQuestions > 0 ? Math.round((answeredCount / totalQuestions) * 100) : 0;

      res.json({
        lessonId,
        userId,
        score,
        answeredCount,
        totalQuestions,
        feedback: score >= 80
          ? '🎉 Excellent! You have a strong understanding of this topic.'
          : score >= 50
          ? '👍 Good effort! Review the notes to reinforce your knowledge.'
          : '📚 Keep studying! Try reviewing the lesson notes and try again.',
        submittedAt: new Date().toISOString(),
      });
    } catch (error: any) {
      res.status(500).json({ error: 'Failed to submit quiz', message: error.message });
    }
  }
}
