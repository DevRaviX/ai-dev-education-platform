import { Request, Response } from 'express';
import Lesson from '../../models/Lesson';

class LessonController {
  async createLesson(req: Request, res: Response): Promise<void> {
    try {
      const lesson = new Lesson(req.body);
      await lesson.save();
      res.status(201).json(lesson);
    } catch (error: any) {
      res.status(500).json({ error: 'Failed to create lesson', message: error.message });
    }
  }

  async getLessons(req: Request, res: Response): Promise<void> {
    try {
      const { category, difficulty, limit = 50 } = req.query;
      const filter: Record<string, any> = {};
      if (category) filter.category = category;
      if (difficulty) filter.difficulty = difficulty;

      const lessons = await Lesson.find(filter)
        .sort({ createdAt: -1 })
        .limit(Number(limit));
      res.json(lessons);
    } catch (error: any) {
      res.status(500).json({ error: 'Failed to get lessons', message: error.message });
    }
  }

  // FIX: was missing — GET /:id was incorrectly calling getLessons
  async getLessonById(req: Request, res: Response): Promise<void> {
    try {
      const lesson = await Lesson.findById(req.params.id);
      if (!lesson) {
        res.status(404).json({ error: 'Lesson not found' });
        return;
      }
      res.json(lesson);
    } catch (error: any) {
      res.status(500).json({ error: 'Failed to get lesson', message: error.message });
    }
  }

  async updateLesson(req: Request, res: Response): Promise<void> {
    try {
      const lesson = await Lesson.findByIdAndUpdate(req.params.id, req.body, { new: true });
      if (!lesson) {
        res.status(404).json({ error: 'Lesson not found' });
        return;
      }
      res.json(lesson);
    } catch (error: any) {
      res.status(500).json({ error: 'Failed to update lesson', message: error.message });
    }
  }

  async deleteLesson(req: Request, res: Response): Promise<void> {
    try {
      const lesson = await Lesson.findByIdAndDelete(req.params.id);
      if (!lesson) {
        res.status(404).json({ error: 'Lesson not found' });
        return;
      }
      res.json({ message: 'Lesson deleted successfully' });
    } catch (error: any) {
      res.status(500).json({ error: 'Failed to delete lesson', message: error.message });
    }
  }
}

export default new LessonController();