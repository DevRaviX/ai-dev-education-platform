import { Job } from 'bullmq';
import { createWorker, scriptQueue } from '../config/queue';
import { discoverTrendingTopics } from '../services/contentEngine/topicDiscovery';

/**
 * Topic Worker
 *
 * Scheduled to run every N hours (via a cron-style scheduler or external trigger).
 * Discovers trending topics and pushes them to the script queue.
 */
export const startTopicWorker = () => {
  const worker = createWorker('topic-discovery', async (job: Job) => {
    console.log(`[TopicWorker] Processing job ${job.id}`);

    const topics = await discoverTrendingTopics();
    const topTopics = topics.slice(0, job.data.count || 3);

    for (const topic of topTopics) {
      await scriptQueue.add('generate-lesson', { topic: topic.topic, source: topic.source });
      console.log(`[TopicWorker] Queued script job for: "${topic.topic}"`);
    }

    return { topicsQueued: topTopics.length };
  });

  worker.on('completed', (job) => {
    console.log(`[TopicWorker] ✅ Job ${job.id} completed`);
  });

  worker.on('failed', (job, err) => {
    console.error(`[TopicWorker] ❌ Job ${job?.id} failed:`, err.message);
  });

  console.log('[TopicWorker] Started and listening for jobs');
  return worker;
};
