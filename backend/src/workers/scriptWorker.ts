import { Job } from 'bullmq';
import { createWorker, renderQueue } from '../config/queue';
import { generateLessonFromTopic } from '../services/contentEngine/lessonGenerator';
import { buildShortsScript } from '../services/contentEngine/scriptBuilder';
import Lesson from '../models/Lesson';

/**
 * Script Worker
 *
 * Processes topics from the script queue:
 * 1. Generates a lesson using AI
 * 2. Builds the high-retention Shorts script
 * 3. Saves to database
 * 4. Pushes to render queue
 */
export const startScriptWorker = () => {
  const worker = createWorker('script-generation', async (job: Job) => {
    const { topic } = job.data;
    console.log(`[ScriptWorker] Generating lesson for: "${topic}"`);

    const generated = await generateLessonFromTopic(topic);
    const script = buildShortsScript({
      topic,
      title: generated.title,
      code: generated.code,
      notes: generated.notes,
      difficulty: generated.difficulty,
      category: generated.category,
    });

    const lesson = await new Lesson({
      title: generated.title,
      video: '',
      notes: generated.notes,
      quiz: JSON.stringify(generated.quiz),
      difficulty: generated.difficulty,
      category: generated.category,
      duration: generated.duration,
      tags: generated.tags,
      shortsScript: script.fullScript,
      description: generated.description,
    }).save();

    console.log(`[ScriptWorker] Saved lesson: ${lesson._id}`);

    // Push to render queue
    await renderQueue.add('render-video', {
      lessonId: lesson._id.toString(),
      title: lesson.title,
      script: script.fullScript,
      code: generated.code,
    });

    return { lessonId: lesson._id.toString(), title: lesson.title };
  });

  worker.on('completed', (job) =>
    console.log(`[ScriptWorker] ✅ Job ${job.id} done — lesson: ${job.returnvalue?.title}`)
  );
  worker.on('failed', (job, err) =>
    console.error(`[ScriptWorker] ❌ Job ${job?.id} failed:`, err.message)
  );

  console.log('[ScriptWorker] Started');
  return worker;
};
