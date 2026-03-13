import { Router, Request, Response } from 'express';
import { discoverTrendingTopics } from '../../services/contentEngine/topicDiscovery';
import { generateLessonFromTopic } from '../../services/contentEngine/lessonGenerator';
import { buildShortsScript } from '../../services/contentEngine/scriptBuilder';
import { uploadToYouTube, schedulePublishTimes } from '../../services/contentEngine/youtubeUploader';
import { renderShortsVideo } from '../../services/contentEngine/videoRenderer';
import { recordEvent } from '../../services/analytics/analyticsService';
import Lesson from '../../models/Lesson';
import fs from 'fs';
import path from 'path';
import { processAutomatedShort, getJobStatus, uploadRenderedShort } from '../../workers/shortsWorker';
import { videoQueue } from '../../workers/videoQueue';
import { generateShortsScript } from '../../services/shorts/scriptEngine';
import { generateLongFormScript } from '../../services/long/storyEngine';
import { generateSingleVisual } from '../../services/shorts/visualEngine';
import { renderScene, renderFinalVideo, renderDraftPreview, CaptionStyleConfig } from '../../services/shorts/renderEngine';
import { generateAudioFiles } from '../../services/shorts/audioEngine';
import { generateVisuals } from '../../services/shorts/visualEngine';
import { schedulePublish, getScheduledPosts, cancelScheduledPost } from '../../services/scheduleService';
import { getTrendingTopics } from '../../services/discoveryEngine';

const router = Router();

/**
 * POST /api/pipeline/trigger
 *
 * Manually triggers the content generation pipeline.
 * In production this would be invoked by the topic worker on a schedule.
 *
 * Body (all optional):
 *   topic: string  — override auto-discovered topic
 *   upload: boolean — whether to upload to YouTube (default: false)
 */
router.post('/trigger', async (req: Request, res: Response) => {
  try {
    const { topic: forcedTopic, upload = false } = req.body;

    // Step 1: Topic Discovery
    let topic = forcedTopic;
    if (!topic) {
      const topics = await discoverTrendingTopics();
      topic = topics[0]?.topic || 'React hooks explained simply';
    }
    console.log(`[Pipeline] Topic: "${topic}"`);

    // Step 2: Generate Lesson with AI
    const generated = await generateLessonFromTopic(topic);
    console.log(`[Pipeline] Lesson generated: "${generated.title}"`);

    // Step 3: Build Shorts Script
    const script = buildShortsScript({
      topic,
      title: generated.title,
      code: generated.code,
      notes: generated.notes,
      difficulty: generated.difficulty,
      category: generated.category,
    });

    // Step 4: Save lesson to database
    const lesson = await new Lesson({
      title: generated.title,
      video: '',
      youtubeUrl: '',
      notes: generated.notes,
      quiz: JSON.stringify(generated.quiz),
      difficulty: generated.difficulty,
      category: generated.category,
      duration: generated.duration,
      tags: generated.tags,
      shortsScript: script.fullScript,
      description: generated.description,
    }).save();
    console.log(`[Pipeline] Lesson saved: ${lesson._id}`);

    // Step 5: Background Video Generation
    (async () => {
      try {
        console.log(`[Pipeline] Starting background video render for lesson: ${lesson._id}`);
        // Ensure public/videos directory exists
        const videoDir = path.join(__dirname, '../../../public/videos');
        if (!fs.existsSync(videoDir)) fs.mkdirSync(videoDir, { recursive: true });
        
        const videoFilename = `${lesson._id}.mp4`;
        const outputPath = path.join(videoDir, videoFilename);
        
        await renderShortsVideo({
          title: lesson.title,
          script: script.fullScript,
          code: generated.code || '',
          outputPath
        });
        
        // Update database with URL
        const videoUrl = `http://localhost:${process.env.PORT || 3001}/public/videos/${videoFilename}`;
        await Lesson.findByIdAndUpdate(lesson._id, { video: videoUrl });
        console.log(`[Pipeline] Video render complete and DB updated: ${videoUrl}`);
      } catch (e: any) {
        console.error(`[Pipeline] Async Video Render failed:`, e.message);
      }
    })();

    // Step 6: (Optional) Upload to YouTube
    let youtubeResult = null;
    if (upload && process.env.YOUTUBE_CLIENT_ID) {
      // Note: videoRenderer would run here in a full worker setup
      // For now we mark it as pending
      console.log('[Pipeline] YouTube upload requested — video render would run here');
    }

    // Step 7: Record analytics event
    await recordEvent('pipeline_trigger', { meta: { topic, lessonId: lesson._id.toString() } });

    res.json({
      success: true,
      message: 'Pipeline completed successfully',
      lesson: {
        id: lesson._id,
        title: lesson.title,
        category: lesson.category,
        difficulty: lesson.difficulty,
        duration: lesson.duration,
        shortsScriptPreview: script.hook,
        estimatedDurationSeconds: script.estimatedDurationSeconds,
      },
      youtubeResult,
    });
  } catch (err: any) {
    console.error('[Pipeline] Error:', err.message);
    res.status(500).json({ error: 'Pipeline failed', message: err.message });
  }
});

/**
 * GET /api/pipeline/topics
 * Preview trending topics without running the full pipeline.
 */
router.get('/topics', async (_req: Request, res: Response) => {
  try {
    const topics = await discoverTrendingTopics();
    res.json({ topics: topics.slice(0, 20) });
  } catch (err: any) {
    res.status(500).json({ error: 'Topic discovery failed', message: err.message });
  }
});

/**
 * POST /api/pipeline/auto-generate
 * Automatically discovers a trending topic, generates a script, and queues a render.
 */
router.post('/auto-generate', async (req: Request, res: Response) => {
  try {
    console.log('[Pipeline] Auto-generate triggered (delegating to worker)');
    
    // We start the job immediately. The worker will handle discovery if no topic is provided.
    const topic = '';
    const script = null;
    const options = {
        autoDiscover: true, // Trigger automation flow in worker
        style: req.body.style || 'premium',
        captionStyle: req.body.captionStyle,
        abTest: req.body.abTest === true
    };
    
    // Add job to queue
    const job = await videoQueue.add('render-short', { 
      topic, 
      script, 
      options 
    });
    res.json({
        success: true,
        message: req.body.abTest ? 'Auto-pilot initialized with A/B Testing' : 'Auto-pilot initialized',
        jobId: job.id
    });
  } catch (err: any) {
    console.error('[Pipeline] Auto-generate error:', err.message);
    res.status(500).json({ error: 'Auto-generation failed', message: err.message });
  }
});


/**
 * GET /api/pipeline/test-render
 * Temporary test route to trigger the Fully AI video generation synchronously
 */
router.get('/test-render', async (req: Request, res: Response) => {
  try {
    console.log('[TestRender] Starting fully AI video render...');
    const result = await renderShortsVideo({
      title: "Cyberpunk React Tutorial",
      script: "React is the best library for building futuristic user interfaces. The virtual DOM guarantees maximum frame rates. Always keep your components small and focused.",
      code: "const VirtualDOM = true;",
      outputPath: `/tmp/test-render-${Date.now()}.mp4`
    });
    console.log('[TestRender] Done:', result);
    res.json(result);
  } catch (err: any) {
    console.error('[TestRender] Error:', err);
    res.status(500).json({ error: err.message });
  }
});

/**
 * POST /api/pipeline/generate-script
 * Interactive Step 1: Just generate the script and return it to UI.
 */
router.post('/generate-script', async (req: Request, res: Response) => {
  try {
    const { topic } = req.body;
    const targetTopic = topic || "Mind-blowing coding facts";
    console.log(`[Pipeline] Generating script for interactive flow: ${targetTopic}`);
    const script = await generateShortsScript(targetTopic);
    res.json({ success: true, script });
  } catch (err: any) {
    res.status(500).json({ error: 'Failed to generate script', message: err.message });
  }
});

/**
 * POST /api/pipeline/generate-long-script
 * Interactive Step 1 for Long-Form: Generate script and return it to UI.
 */
router.post('/generate-long-script', async (req: Request, res: Response) => {
  try {
    const { topic } = req.body;
    const targetTopic = topic || "Deep dive into AI advancements";
    console.log(`[Pipeline] Generating long-form script wrapper: ${targetTopic}`);
    const script = await generateLongFormScript(targetTopic);
    res.json({ success: true, script });
  } catch (err: any) {
    res.status(500).json({ error: 'Failed to generate long-form script', message: err.message });
  }
});

/**
 * POST /api/pipeline/render-from-script
 * Interactive Step 2: Trigger rendering using an explicitly provided script and return a JobId.
 */
router.post('/render-from-script', async (req: Request, res: Response) => {
  try {
    const { topic, script, style, captionStyle } = req.body;
    if (!script) {
        return res.status(400).json({ error: 'Missing script in request body' });
    }

    const jobId = `job_interactive_${Date.now()}`;
    const targetTopic = topic || "Custom Script Render";
    
    // Add to the BullMQ queue for background processing
    await videoQueue.add(`render_${jobId}`, {
        topic: targetTopic,
        script,
        jobId,
        options: { 
            skipUpload: true,
            style: style || 'premium',
            captionStyle: captionStyle || undefined,
        }
    });

    res.json({ success: true, jobId, message: 'Render started.' });
  } catch (err: any) {
    res.status(500).json({ error: 'Failed to start short generation', message: err.message });
  }
});

/**
 * POST /api/pipeline/upload-short
 * Interactive Step 4: Upload a previously rendered video using its jobId.
 */
router.post('/upload-short', async (req: Request, res: Response) => {
    try {
        const { jobId, title, bodyText } = req.body;
        if (!jobId || !title || !bodyText) {
            return res.status(400).json({ error: 'Missing jobId, title, or bodyText parameters.' });
        }
        
        // Start the upload in the background
        uploadRenderedShort(jobId, title, bodyText).catch(err => {
            console.error(`[Pipeline] Async upload failed for job ${jobId}:`, err);
        });

        res.json({ success: true, message: 'Upload started. Check status for updates.' });
    } catch (err: any) {
        res.status(500).json({ error: 'Failed to start upload', message: err.message });
    }
});

/**
 * GET /api/pipeline/status/:jobId
 * Interactive Step 3: Poll the status of a specific job.
 */
router.get('/status/:jobId', (req: Request, res: Response) => {
    const { jobId } = req.params;
    const status = getJobStatus(jobId);
    if (!status) {
        return res.status(404).json({ error: 'Job not found or not started yet' });
    }
    res.json(status);
});

/**
 * GET /api/pipeline/library
 * Library: Get all generated short drafts from the temp directory.
 */
router.get('/library', async (req: Request, res: Response) => {
    try {
        const jobsDir = path.join(process.cwd(), 'temp_shorts_jobs');
        if (!fs.existsSync(jobsDir)) {
            return res.json([]);
        }

        const jobs: any[] = [];
        const folders = fs.readdirSync(jobsDir);

        for (const folder of folders) {
            const statusFile = path.join(jobsDir, folder, 'status.json');
            if (fs.existsSync(statusFile)) {
                try {
                    const statusData = JSON.parse(fs.readFileSync(statusFile, 'utf-8'));
                    jobs.push({
                        jobId: folder,
                        ...statusData
                    });
                } catch (e) {
                    console.error(`Failed to parse status for job ${folder}`);
                }
            }
        }

        // Sort newest first based on createdAt metadata we added
        jobs.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
        res.json(jobs);
    } catch (err: any) {
        res.status(500).json({ error: 'Failed to fetch library', message: err.message });
    }
});

/**
 * DELETE /api/pipeline/library/:jobId
 * Library: Delete a generated short draft.
 */
router.delete('/library/:jobId', async (req: Request, res: Response) => {
    try {
        const jobId = req.params.jobId;
        // Basic sanitization
        if (!jobId || jobId.includes('..') || jobId.includes('/')) {
            return res.status(400).json({ error: 'Invalid Job ID' });
        }

        const workDir = path.join(process.cwd(), 'temp_shorts_jobs', jobId);
        if (fs.existsSync(workDir)) {
            fs.rmSync(workDir, { recursive: true, force: true });
        }
        res.json({ success: true, message: 'Draft deleted' });
    } catch (err: any) {
         res.status(500).json({ error: 'Failed to delete draft', message: err.message });
    }
});

/**
 * POST /api/pipeline/swap-visual
 * Interactive Step: Regenerate a specific visual for a scene.
 */
router.post('/swap-visual', async (req: Request, res: Response) => {
    try {
        const { jobId, sceneIndex, keyword, style } = req.body;
        if (!jobId || sceneIndex === undefined) {
            return res.status(400).json({ error: 'Missing jobId or sceneIndex' });
        }

        const workDir = path.join(process.cwd(), 'temp_shorts_jobs', jobId);
        if (!fs.existsSync(workDir)) {
            return res.status(404).json({ error: 'Job directory not found' });
        }

        console.log(`[Pipeline] Swapping visual for Job ${jobId}, Scene ${sceneIndex} with keyword: ${keyword}`);
        
        // 1. Generate new visual
        await generateSingleVisual(keyword, workDir, sceneIndex);
        
        // 2. Re-render specific scene
        const scenePath = await renderScene(sceneIndex, workDir, style || 'premium');
        
        // 3. Re-concatenate all scenes
        // Find all existing rendered scenes in order
        const files = fs.readdirSync(workDir);
        const sceneFiles = files
            .filter(f => f.startsWith('rendered_scene_') && f.endsWith('.mp4'))
            .sort((a, b) => {
                const idxA = parseInt(a.split('_')[2]);
                const idxB = parseInt(b.split('_')[2]);
                return idxA - idxB;
            })
            .map(f => path.join(workDir, f));

        const outputFilename = `final_${jobId}.mp4`;
        const finalVideoPath = await renderFinalVideo(sceneFiles, workDir, outputFilename);
        
        // Update status.json if it exists
        const statusFile = path.join(workDir, 'status.json');
        if (fs.existsSync(statusFile)) {
            const status = JSON.parse(fs.readFileSync(statusFile, 'utf-8'));
            status.lastUpdated = Date.now();
            status.videoUrl = `http://localhost:${process.env.PORT || 3001}/public/videos/temp/${outputFilename}`;
            
            // Also copy the final video to the public temp dir for immediate viewing
            const publicTempDir = path.join(process.cwd(), 'public/videos/temp');
            if (!fs.existsSync(publicTempDir)) fs.mkdirSync(publicTempDir, { recursive: true });
            fs.copyFileSync(finalVideoPath, path.join(publicTempDir, outputFilename));
            
            fs.writeFileSync(statusFile, JSON.stringify(status, null, 2));
        }

        res.json({ 
            success: true, 
            message: 'Visual swapped and video re-rendered',
            videoUrl: `http://localhost:${process.env.PORT || 3001}/public/videos/temp/${outputFilename}`
        });
    } catch (err: any) {
        console.error('[Pipeline] Swap Visual failed:', err);
        res.status(500).json({ error: 'Failed to swap visual', message: err.message });
    }
});

/**
 * POST /api/pipeline/preview
 * Draft Preview: Generate a fast, low-res preview of the first 2 scenes.
 * Uses 360x640, CRF 40, ultrafast — renders in ~2-3 seconds.
 */
router.post('/preview', async (req: Request, res: Response) => {
    try {
        const { topic, script, style, captionStyle } = req.body;
        if (!script) {
            return res.status(400).json({ error: 'Missing script in request body' });
        }

        const jobId = `preview_${Date.now()}`;
        const workDir = path.join(process.cwd(), 'temp_shorts_jobs', jobId);
        if (!fs.existsSync(workDir)) fs.mkdirSync(workDir, { recursive: true });

        console.log(`[Preview] Starting draft preview for: ${topic || script.title}`);

        // 1. Generate audio for first 2 scenes
        const audioResults = await generateAudioFiles(script, workDir);

        // 2. Fetch visuals for first 2 scenes  
        const previewKeywords = audioResults.slice(0, 2).map(a => a.keyword);
        await generateVisuals(previewKeywords, workDir);

        // 3. Fast draft render (360x640, CRF 40, ultrafast)
        const previewSceneCount = Math.min(audioResults.length, 2);
        const result = await renderDraftPreview(
            previewSceneCount, workDir,
            style || 'premium',
            captionStyle || undefined
        );

        const previewUrl = `http://localhost:${process.env.PORT || 3001}/public/temp_shorts/${jobId}/draft_preview.mp4`;

        res.json({ 
            success: true, 
            previewUrl,
            previewPath: result.finalVideoPath,
            jobId,
            message: 'Draft preview generated' 
        });
    } catch (err: any) {
        console.error('[Preview] Error:', err);
        res.status(500).json({ error: 'Failed to generate preview', message: err.message });
    }
});

/**
 * POST /api/pipeline/schedule
 * Schedule a rendered video for future publish using BullMQ delayed jobs.
 */
router.post('/schedule', async (req: Request, res: Response) => {
    try {
        const { jobId, publishAt, platform, title, bodyText } = req.body;
        if (!jobId || !publishAt || !title) {
            return res.status(400).json({ error: 'Missing required fields: jobId, publishAt, title' });
        }

        const publishDate = new Date(publishAt);
        if (publishDate <= new Date()) {
            return res.status(400).json({ error: 'publishAt must be in the future' });
        }

        const scheduledPost = await schedulePublish({
            jobId,
            publishAt: publishDate,
            platform: platform || 'youtube',
            title,
            bodyText: bodyText || '',
        });

        res.json({ 
            success: true, 
            scheduledPost,
            message: `Scheduled for ${publishDate.toISOString()}` 
        });
    } catch (err: any) {
        res.status(500).json({ error: 'Failed to schedule', message: err.message });
    }
});

/**
 * GET /api/pipeline/schedule
 * List all scheduled posts.
 */
router.get('/schedule', async (_req: Request, res: Response) => {
    try {
        const posts = await getScheduledPosts();
        res.json(posts);
    } catch (err: any) {
        res.status(500).json({ error: 'Failed to fetch schedule', message: err.message });
    }
});

/**
 * DELETE /api/pipeline/schedule/:id
 * Cancel a pending scheduled post.
 */
router.delete('/schedule/:id', async (req: Request, res: Response) => {
    try {
        const post = await cancelScheduledPost(req.params.id);
        res.json({ success: true, post, message: 'Scheduled post cancelled' });
    } catch (err: any) {
        res.status(400).json({ error: err.message });
    }
});

export default router;
