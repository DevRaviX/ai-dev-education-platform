export interface Lesson {
  id: string;
  title: string;
  video: string;
  notes: string;
  quiz: string;
  difficulty?: 'Beginner' | 'Intermediate' | 'Advanced';
  duration?: number;
  category?: string;
  youtubeUrl?: string;
  createdAt?: Date;
  updatedAt?: Date;
}

export interface User {
  id: string;
  username: string;
  email: string;
  avatarUrl?: string;
  createdAt?: Date;
  updatedAt?: Date;
}

export interface Progress {
  userId: string;
  lessonId: string;
  completionStatus: boolean;
  progressPercentage?: number;
  updatedAt?: Date;
}

export interface ApiResponse<T> {
  data: T;
  message: string;
  success: boolean;
}

export interface QuizResult {
  lessonId: string;
  userId: string;
  score: number;
  answers: string[];
  submittedAt: Date;
}