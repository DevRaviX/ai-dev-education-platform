import { Queue, Worker, Job } from 'bullmq';
import { uploadRenderedShort } from '../workers/shortsWorker';
import ScheduledPost from '../models/ScheduledPost';

const REDIS_HOST = process.env.REDIS_HOST || '127.0.0.1';
const REDIS_PORT = parseInt(process.env.REDIS_PORT || '6379');

// Separate queue for scheduled publish jobs
export const publishQueue = new Queue('scheduled-publish', {
    connection: { host: REDIS_HOST, port: REDIS_PORT },
});

// Worker that processes scheduled publish jobs
const publishWorker = new Worker('scheduled-publish', async (job: Job) => {
    const { scheduledPostId, jobId, title, bodyText } = job.data;
    console.log(`[ScheduleWorker] Processing scheduled publish for job ${jobId}`);

    try {
        // Update status to processing
        await ScheduledPost.findByIdAndUpdate(scheduledPostId, { status: 'processing' });

        // Upload to YouTube
        const resultUrl = await uploadRenderedShort(jobId, title, bodyText);

        // Update status to published
        await ScheduledPost.findByIdAndUpdate(scheduledPostId, { 
            status: 'published', 
            resultUrl 
        });

        console.log(`[ScheduleWorker] Successfully published scheduled post ${scheduledPostId}: ${resultUrl}`);
    } catch (error: any) {
        console.error(`[ScheduleWorker] Failed to publish scheduled post ${scheduledPostId}:`, error.message);
        await ScheduledPost.findByIdAndUpdate(scheduledPostId, { 
            status: 'failed', 
            errorDetail: error.message 
        });
        throw error;
    }
}, {
    connection: { host: REDIS_HOST, port: REDIS_PORT },
    concurrency: 1,
});

publishWorker.on('completed', (job) => {
    console.log(`[ScheduleWorker] Publish job ${job.id} completed`);
});

publishWorker.on('failed', (job, err) => {
    console.error(`[ScheduleWorker] Publish job ${job?.id} failed: ${err.message}`);
});

console.log('[ScheduleWorker] Scheduled publish worker started.');

/**
 * Schedule a rendered video for future publish.
 * Uses BullMQ delayed jobs — no cron needed, survives restarts.
 */
export const schedulePublish = async (params: {
    jobId: string;
    publishAt: Date;
    platform: 'youtube' | 'tiktok' | 'instagram';
    title: string;
    bodyText: string;
}): Promise<any> => {
    const { jobId, publishAt, platform, title, bodyText } = params;

    // Save to MongoDB for tracking
    const scheduledPost = await new ScheduledPost({
        jobId,
        platform,
        publishAt,
        title,
        bodyText,
        status: 'pending',
    }).save();

    // Calculate delay in milliseconds
    const delay = Math.max(0, new Date(publishAt).getTime() - Date.now());

    // Add to BullMQ with delay — it will automatically fire at the right time
    await publishQueue.add(
        `publish_${jobId}`,
        {
            scheduledPostId: scheduledPost._id.toString(),
            jobId,
            title,
            bodyText,
            platform,
        },
        {
            delay,
            attempts: 3,
            backoff: { type: 'exponential', delay: 5000 },
        }
    );

    console.log(`[Schedule] Scheduled publish for job ${jobId} at ${publishAt} (delay: ${Math.round(delay / 1000)}s)`);
    return scheduledPost;
};

/**
 * Get all scheduled posts, sorted by publishAt.
 */
export const getScheduledPosts = async () => {
    return ScheduledPost.find().sort({ publishAt: -1 }).lean();
};

/**
 * Cancel a scheduled post. Attempts to remove the BullMQ job as well.
 */
export const cancelScheduledPost = async (postId: string) => {
    const post = await ScheduledPost.findById(postId);
    if (!post) throw new Error('Scheduled post not found');
    if (post.status !== 'pending') throw new Error('Can only cancel pending posts');

    post.status = 'cancelled';
    await post.save();

    // Try to remove from BullMQ queue
    try {
        const jobs = await publishQueue.getDelayed();
        for (const job of jobs) {
            if (job.data.scheduledPostId === postId) {
                await job.remove();
                console.log(`[Schedule] Removed BullMQ job for cancelled post ${postId}`);
                break;
            }
        }
    } catch (err) {
        console.warn(`[Schedule] Could not remove BullMQ job for post ${postId}:`, err);
    }

    return post;
};
