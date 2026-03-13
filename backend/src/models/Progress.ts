import mongoose, { Document, Schema } from 'mongoose';

export interface IProgress extends Document {
  userId: mongoose.Types.ObjectId;
  lessonId: mongoose.Types.ObjectId;
  completionStatus: boolean;
  progressPercentage: number;
}

const ProgressSchema: Schema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    lessonId: { type: Schema.Types.ObjectId, ref: 'Lesson', required: true },
    completionStatus: { type: Boolean, default: false },
    progressPercentage: { type: Number, default: 0, min: 0, max: 100 },
  },
  { timestamps: true }
);

// Compound index for fast user-lesson lookups
ProgressSchema.index({ userId: 1, lessonId: 1 }, { unique: true });

export default mongoose.model<IProgress>('Progress', ProgressSchema);