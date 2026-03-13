import { Queue, Worker, QueueEvents } from 'bullmq';
import { createClient } from 'redis';

const REDIS_URL = process.env.REDIS_URL || 'redis://localhost:6379';

// Redis connection options for BullMQ
export const redisConnection = {
  host: REDIS_URL.replace('redis://', '').split(':')[0] || 'localhost',
  port: Number(REDIS_URL.split(':').pop()) || 6379,
};

// Queue definitions
export const QUEUES = {
  TOPIC: 'topic-discovery',
  SCRIPT: 'script-generation',
  RENDER: 'video-render',
  UPLOAD: 'youtube-upload',
} as const;

/**
 * Creates a BullMQ queue by name.
 */
export const createQueue = (name: string) =>
  new Queue(name, { connection: redisConnection });

/**
 * Creates a BullMQ worker for a queue.
 */
export const createWorker = (
  name: string,
  processor: (job: any) => Promise<any>
) =>
  new Worker(name, processor, {
    connection: redisConnection,
    concurrency: 2,
  });

export const createQueueEvents = (name: string) =>
  new QueueEvents(name, { connection: redisConnection });

// Pre-built queue instances
export const topicQueue = createQueue(QUEUES.TOPIC);
export const scriptQueue = createQueue(QUEUES.SCRIPT);
export const renderQueue = createQueue(QUEUES.RENDER);
export const uploadQueue = createQueue(QUEUES.UPLOAD);

console.log('[Queue] BullMQ queues initialized');
