import mongoose, { Schema, Document } from 'mongoose';

export interface IScheduledPost extends Document {
    jobId: string;
    platform: 'youtube' | 'tiktok' | 'instagram';
    publishAt: Date;
    status: 'pending' | 'processing' | 'published' | 'failed' | 'cancelled';
    title: string;
    bodyText: string;
    resultUrl?: string;
    errorDetail?: string;
    createdAt: Date;
    updatedAt: Date;
}

const ScheduledPostSchema: Schema = new Schema({
    jobId: { type: String, required: true },
    platform: { type: String, required: true, enum: ['youtube', 'tiktok', 'instagram'], default: 'youtube' },
    publishAt: { type: Date, required: true },
    status: { type: String, required: true, enum: ['pending', 'processing', 'published', 'failed', 'cancelled'], default: 'pending' },
    title: { type: String, required: true },
    bodyText: { type: String, default: '' },
    resultUrl: { type: String, default: '' },
    errorDetail: { type: String, default: '' },
}, {
    timestamps: true,
});

// Index for efficient querying of due posts
ScheduledPostSchema.index({ status: 1, publishAt: 1 });

export default mongoose.model<IScheduledPost>('ScheduledPost', ScheduledPostSchema);
