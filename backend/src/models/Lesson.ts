import mongoose, { Document, Schema } from 'mongoose';

export interface ILesson extends Document {
  title: string;
  video: string;
  notes: string;
  quiz: string;
  youtubeUrl?: string;
  difficulty: 'Beginner' | 'Intermediate' | 'Advanced';
  duration?: number;
  category?: string;
  tags?: string[];
  shortsScript?: string;
  longScript?: string;
  description?: string;
}

const LessonSchema: Schema = new Schema(
  {
    title: { type: String, required: true },
    video: { type: String, default: '' },
    notes: { type: String, required: true },
    quiz: { type: String, required: true },
    youtubeUrl: { type: String },
    difficulty: {
      type: String,
      enum: ['Beginner', 'Intermediate', 'Advanced'],
      default: 'Beginner',
    },
    duration: { type: Number, default: 60 },
    category: { type: String, default: 'General' },
    tags: [{ type: String }],
    shortsScript: { type: String },
    longScript: { type: String },
    description: { type: String },
  },
  { timestamps: true }
);

export default mongoose.model<ILesson>('Lesson', LessonSchema);