/// <reference path="./types.d.ts" />
import 'dotenv/config';
import express, { Request, Response, NextFunction } from 'express';
import helmet from 'helmet';
import cors from 'cors';
import { connectToDatabase } from './config/database';
import { seedDatabase } from './utils/seedDatabase';
import lessonRoutes from './api/routes/lessons';
import userRoutes from './api/routes/users';
import progressRoutes from './api/routes/progress';
import quizRoutes from './api/routes/quiz';
import pipelineRoutes from './api/routes/pipeline';
import recommendationRoutes from './api/routes/recommendations';
import analyticsRoutes from './api/routes/analytics';
import authRoutes from './api/routes/auth';
import { verifyToken } from './middleware/auth';
import { initFactoryScheduler } from './services/factoryScheduler';

declare global {
  namespace Express {
    interface Request {
      user?: any;
    }
  }
}

const app = express();
const PORT = process.env.PORT || 3001;

// ── Public Routes (Before Security specifically to allow media streaming CORS) ─
import path from 'path';

// Apply static serving BEFORE helmet so helmet doesn't lock down media
app.use('/public', express.static(path.join(__dirname, '../public')));
app.use('/public/temp_shorts', express.static(path.join(process.cwd(), 'temp_shorts_jobs'), {
    etag: false,
    maxAge: 0,
    setHeaders: (res, path, stat) => {
        res.set('Cache-Control', 'no-store, no-cache, must-revalidate, private');
    }
}));

// ── Security & Parsing ──────────────────────────────────────────────────────
app.use(helmet({
  crossOriginResourcePolicy: false,
  crossOriginEmbedderPolicy: false
}));
app.use(cors({ origin: process.env.CORS_ORIGIN || 'http://localhost:3000' }));
app.use(express.json());

// ── Database ────────────────────────────────────────────────────────────────
connectToDatabase().then(() => seedDatabase());

// ── Health Check ────────────────────────────────────────────────────────────
app.get('/api/health', (_req: Request, res: Response) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// ── Other Public API Routes ─────────────────────────────────────────────────
app.use('/api/users', userRoutes);
app.use('/api/lessons', lessonRoutes);

// ── Protected Routes ─────────────────────────────────────────────────────────
app.use(authRoutes);
app.use('/api/progress', verifyToken, progressRoutes);
app.use('/api/quiz', verifyToken, quizRoutes);
app.use('/api/recommendations', verifyToken, recommendationRoutes);
app.use('/api/analytics', analyticsRoutes);

// ── Content Pipeline (admin-only in production) ───────────────────────────────
app.use('/api/pipeline', pipelineRoutes);

// ── 404 Handler ──────────────────────────────────────────────────────────────
app.use((_req: Request, res: Response) => {
  res.status(404).json({ error: 'Route not found' });
});

// ── Global Error Handler ─────────────────────────────────────────────────────
app.use((err: Error, _req: Request, res: Response, _next: NextFunction) => {
  console.error('[Error]', err.message);
  res.status(500).json({ error: 'Internal server error', message: err.message });
});

// ── Start Server ─────────────────────────────────────────────────────────────
app.listen(PORT, () => {
  console.log(`🚀 Server running at http://localhost:${PORT}`);
  console.log(`📡 Health: http://localhost:${PORT}/api/health`);
  
  // Initialize Viral Factory Automation
  initFactoryScheduler();
});