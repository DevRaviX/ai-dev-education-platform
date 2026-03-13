import { Queue, Worker, Job } from 'bullmq';
import { processAutomatedShort } from './shortsWorker';
import { ScriptOutput } from '../services/shorts/scriptEngine';

const REDIS_HOST = process.env.REDIS_HOST || '127.0.0.1';
const REDIS_PORT = parseInt(process.env.REDIS_PORT || '6379');

export const videoQueue = new Queue('video-rendering', {
  connection: {
    host: REDIS_HOST,
    port: REDIS_PORT,
  }
});

// Create the worker
const worker = new Worker('video-rendering', async (job: Job) => {
  const { topic, script, jobId, options } = job.data;
  console.log(`[QueueWorker] Processing job ${job.id} for topic: ${topic}`);
  
  try {
    await processAutomatedShort(topic, script, jobId || job.id, options);
  } catch (error) {
    console.error(`[QueueWorker] Error in processAutomatedShort for job ${job.id}:`, error);
    throw error; // Rethrow to let BullMQ handle retries
  }
}, {
  connection: {
    host: REDIS_HOST,
    port: REDIS_PORT,
  },
  concurrency: 1 // Sequential processing to avoid overloading CPU with multiple FFmpeg instances
});

worker.on('completed', (job) => {
  console.log(`[QueueWorker] Job ${job.id} has completed!`);
});

worker.on('failed', (job, err) => {
  console.error(`[QueueWorker] Job ${job?.id} has failed with ${err.message}`);
});

console.log('[QueueWorker] Video rendering worker started and listening for jobs.');
