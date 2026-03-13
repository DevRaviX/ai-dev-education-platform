import mongoose, { Document, Schema } from 'mongoose';

export type AnalyticsEventType =
  | 'lesson_view'
  | 'lesson_complete'
  | 'quiz_submit'
  | 'video_watch'
  | 'pipeline_trigger';

export interface IAnalytics extends Document {
  eventType: AnalyticsEventType;
  userId?: string;
  lessonId?: string;
  value?: number; // e.g. quiz score, watch percentage
  meta?: Record<string, any>;
}

const AnalyticsSchema: Schema = new Schema(
  {
    eventType: {
      type: String,
      required: true,
      enum: ['lesson_view', 'lesson_complete', 'quiz_submit', 'video_watch', 'pipeline_trigger'],
    },
    userId: { type: String },
    lessonId: { type: String },
    value: { type: Number },
    meta: { type: Schema.Types.Mixed },
  },
  { timestamps: true }
);

AnalyticsSchema.index({ eventType: 1, createdAt: -1 });

export default mongoose.model<IAnalytics>('Analytics', AnalyticsSchema);
