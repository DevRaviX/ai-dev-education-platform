import path from 'path';
import fs from 'fs';
import { generateAudioFiles, generateSceneAudio } from '../services/shorts/audioEngine';
import { generateVisuals, generateSingleVisual } from '../services/shorts/visualEngine';
import { renderShort, renderDraftPreview, CaptionStyleConfig } from '../services/shorts/renderEngine';
import { generateThumbnail } from '../services/shorts/thumbnailEngine';
import { uploadToYouTube } from '../services/youtubeService';
import { ScriptOutput, generateShortsScript } from '../services/shorts/scriptEngine';
import { getTrendingTopics } from '../services/discoveryEngine';

export interface JobStatus {
    status: 'pending' | 'discovering' | 'scripting' | 'audio_gen' | 'visuals_gen' | 'rendering' | 'uploading' | 'completed' | 'error';
    progress: number;
    message: string;
    topic?: string;
    scriptTitle?: string;
    createdAt?: number;
    resultUrl?: string; // For YouTube
    videoUrl?: string; // For local preview
    resultUrls?: string[]; // Multiple YouTube URLs for A/B tests
    videoUrls?: string[]; // Multiple local video URLs
    errorDetail?: string;
}

const updateJobStatus = (workDir: string, statusObj: JobStatus) => {
    fs.writeFileSync(path.join(workDir, 'status.json'), JSON.stringify(statusObj, null, 2));
};

export const getJobStatus = (jobId: string): JobStatus | null => {
    const workDir = path.join(process.cwd(), 'temp_shorts_jobs', jobId);
    const statusFile = path.join(workDir, 'status.json');
    if (!fs.existsSync(statusFile)) return null;
    try {
        return JSON.parse(fs.readFileSync(statusFile, 'utf-8'));
    } catch {
        return null;
    }
};

export const processAutomatedShort = async (
    topic: string, 
    providedScript?: ScriptOutput, 
    providedJobId?: string,
    options: { 
        skipUpload?: boolean;
        style?: 'classic' | 'premium';
        captionStyle?: CaptionStyleConfig;
        autoDiscover?: boolean;
        abTest?: boolean;
    } = {}
): Promise<string | { videoPath: string, videoUrl: string }> => {
    // 1. Setup workspace
    const jobId = providedJobId || `job_${Date.now()}`;
    const workDir = path.join(process.cwd(), 'temp_shorts_jobs', jobId);
    if (!fs.existsSync(workDir)) fs.mkdirSync(workDir, { recursive: true });

    const baseStatus: Partial<JobStatus> = {
        topic: topic || 'Discovering...',
        scriptTitle: providedScript?.title || 'Waiting...',
        createdAt: Date.now()
    };

    updateJobStatus(workDir, { ...baseStatus, status: 'pending', progress: 0, message: 'Initialising Auto-Pilot...' } as JobStatus);

    try {
        let finalTopic = topic;

        // 1.5. Optional: Auto-discover trending topic
        if (options.autoDiscover || !finalTopic) {
            console.log(`[ShortsWorker ${jobId}] Discovering trending topics...`);
            updateJobStatus(workDir, { ...baseStatus, status: 'discovering', progress: 5, message: 'Scanning Google Trends...' } as JobStatus);
            
            const trending = await getTrendingTopics('t');
            finalTopic = trending[0] || 'AI Coding Assistant';
            baseStatus.topic = finalTopic;
            console.log(`[ShortsWorker ${jobId}] Topic discovered: ${finalTopic}`);
        }

        console.log(`[ShortsWorker] Starting job for topic: ${finalTopic}`);

        // 2. Generate Script (or use provided)
        let script = providedScript;
        if (!script) {
            console.log(`[ShortsWorker ${jobId}] Generating script...`);
            updateJobStatus(workDir, { ...baseStatus, status: 'scripting', progress: 15, message: 'AI is writing your viral script...' } as JobStatus);
            script = await generateShortsScript(finalTopic);
            baseStatus.scriptTitle = script.title;
        }

        // 3. Asset Generation
        const totalHooks = options.abTest ? script.hooks.length : 1;
        const renderedVideos: { path: string; url: string; hook: string }[] = [];
        const youtubeUrls: string[] = [];

        if (options.abTest) {
            console.log(`[ShortsWorker ${jobId}] A/B Testing Enabled: Generating ${totalHooks} versions.`);
            
            // 3.1 Generate Common Assets (Body + CTA)
            // Note: Body starts at scene index 1 in our stitching logic (Scene 0 is the hook)
            updateJobStatus(workDir, { ...baseStatus, status: 'audio_gen', progress: 25, message: 'Generating common voiceovers...' } as JobStatus);
            const commonScenes = [...script.body, script.cta].filter(Boolean);
            for (let i = 0; i < commonScenes.length; i++) {
                await generateSceneAudio(commonScenes[i], workDir, i + 1, 'scene');
            }

            updateJobStatus(workDir, { ...baseStatus, status: 'visuals_gen', progress: 40, message: 'Sourcing common visuals...' } as JobStatus);
            for (let i = 0; i < commonScenes.length; i++) {
                await generateSingleVisual(commonScenes[i].keyword, workDir, i + 1);
            }

            // 3.2 Loop through hooks
            const hookLabels = ['A', 'B', 'C'];
            for (let i = 0; i < totalHooks; i++) {
                const label = hookLabels[i] || `V${i}`;
                const prefix = `hook_${label}`;
                
                console.log(`[ShortsWorker ${jobId}] Processing Hook ${label}...`);
                updateJobStatus(workDir, { ...baseStatus, status: 'audio_gen', progress: 45 + (i * 10), message: `Synthesizing Hook ${label}...` } as JobStatus);
                
                // Generate Hook Audio at scene index 0
                await generateSceneAudio(script.hooks[i], workDir, 0, prefix);
                
                // Generate Hook Visual
                updateJobStatus(workDir, { ...baseStatus, status: 'visuals_gen', progress: 50 + (i * 10), message: `Sourcing Hook ${label} visuals...` } as JobStatus);
                // We save unique backgrounds for hooks to avoid collisions
                const hookVisualPath = path.join(workDir, `background_${prefix}_0.mp4`);
                await generateSingleVisual(script.hooks[i].keyword, workDir, 0); 
                // Rename if it didn't use the prefix properly (visualEngine currently uses index only)
                // Actually let's fix visualEngine to support prefixes too in a moment, 
                // but for now we'll manually rename or rely on the fact that we render immediately.
                if (fs.existsSync(path.join(workDir, `background_0.mp4`))) {
                    fs.renameSync(path.join(workDir, `background_0.mp4`), hookVisualPath);
                }

                // Render Version
                const outputFilename = `automated_hook_${label}.mp4`;
                updateJobStatus(workDir, { ...baseStatus, status: 'rendering', progress: 55 + (i * 10), message: `Rendering Version ${label}...` } as JobStatus);
                const render = await renderShort(
                    commonScenes.length + 1, workDir, outputFilename,
                    options.style || 'premium',
                    options.captionStyle,
                    prefix
                );

                const videoUrl = `http://localhost:${process.env.PORT || 3001}/public/temp_shorts/${jobId}/${outputFilename}`;
                renderedVideos.push({ path: render.finalVideoPath, url: videoUrl, hook: script.hooks[i].text });

                // Optional Upload
                if (!options.skipUpload) {
                    updateJobStatus(workDir, { ...baseStatus, status: 'uploading', progress: 60 + (i * 10), message: `Uploading Version ${label}...` } as JobStatus);
                    const ytUrl = await uploadToYouTube({
                        videoPath: render.finalVideoPath,
                        title: `${script.title} #shorts`,
                        description: `${script.hooks[i].text}\n\n${script.body.map((b: any) => b.text).join('\n')}\n\n#coding #ai #tech #viral`,
                        tags: ['shorts', 'ai', 'tech', 'coding', 'automation'],
                        privacyStatus: 'public'
                    });
                    youtubeUrls.push(ytUrl);
                }
            }
        } else {
            // SINGLE RENDER LOGIC (Original Flow)
            updateJobStatus(workDir, { ...baseStatus, status: 'audio_gen', progress: 25, message: 'Synthesizing voiceovers...' } as JobStatus);
            const audioResults = await generateAudioFiles(script, workDir);

            updateJobStatus(workDir, { ...baseStatus, status: 'visuals_gen', progress: 50, message: 'Finding background videos...' } as JobStatus);
            const keywords = audioResults.map(a => a.keyword);
            await generateVisuals(keywords, workDir);

            updateJobStatus(workDir, { ...baseStatus, status: 'rendering', progress: 75, message: 'Compositing final video...' } as JobStatus);
            const renderResult = await renderShort(
                audioResults.length, workDir, 'automated_short.mp4',
                options.style || 'premium',
                options.captionStyle
            );

            const videoUrl = `http://localhost:${process.env.PORT || 3001}/public/temp_shorts/${jobId}/automated_short.mp4`;
            renderedVideos.push({ path: renderResult.finalVideoPath, url: videoUrl, hook: script.hooks[0].text });

            if (!options.skipUpload) {
                updateJobStatus(workDir, { ...baseStatus, status: 'uploading', progress: 90, message: 'Uploading to YouTube...' } as JobStatus);
                const ytUrl = await uploadToYouTube({
                    videoPath: renderResult.finalVideoPath,
                    title: `${script.title} #shorts`,
                    description: `${script.hooks[0].text}\n\n${script.body.map((b: any) => b.text).join('\n')}`,
                    tags: ['shorts', 'ai'],
                    privacyStatus: 'public'
                });
                youtubeUrls.push(ytUrl);
            }
        }

        console.log(`[ShortsWorker ${jobId}] All tasks completed.`);
        updateJobStatus(workDir, { 
            ...baseStatus, 
            status: 'completed', 
            progress: 100, 
            message: 'All versions completed!', 
            resultUrl: youtubeUrls[0], // Primary for back-compat
            resultUrls: youtubeUrls,
            videoUrl: renderedVideos[0].url,
            videoUrls: renderedVideos.map(v => v.url)
        } as JobStatus);
        
        return youtubeUrls[0] || { videoPath: renderedVideos[0].path, videoUrl: renderedVideos[0].url };
    } catch (error: any) {
        console.error(`[ShortsWorker ${jobId}] Job failed for topic "${topic}":`, error);
        updateJobStatus(workDir, { ...baseStatus, status: 'error', progress: 0, message: 'Job failed', errorDetail: error.message } as JobStatus);
        throw error;
    }
};

export const uploadRenderedShort = async (jobId: string, scriptTitle: string, scriptBodyText: string): Promise<string> => {
    const workDir = path.join(process.cwd(), 'temp_shorts_jobs', jobId);
    const videoPath = path.join(workDir, 'automated_short.mp4');
    
    if (!fs.existsSync(videoPath)) {
        throw new Error('Video file not found for this job.');
    }

    // Preserve existing metadata
    let existingStatus: Partial<JobStatus> = {};
    const statusFile = path.join(workDir, 'status.json');
    if (fs.existsSync(statusFile)) {
        try {
            existingStatus = JSON.parse(fs.readFileSync(statusFile, 'utf-8'));
        } catch (e) {}
    }

    updateJobStatus(workDir, { ...existingStatus, status: 'uploading', progress: 90, message: 'Uploading to YouTube...' } as JobStatus);
    try {
        const youtubeUrl = await uploadToYouTube({
            videoPath: videoPath,
            title: `${scriptTitle} #shorts #coding #ai`,
            description: `${scriptBodyText}\n\n#shorts #technology #automation #aitips`,
            tags: ['shorts', 'coding', 'ai', 'facts', 'technology'],
            privacyStatus: 'public'
        });

        updateJobStatus(workDir, { ...existingStatus, status: 'completed', progress: 100, message: 'Done!', resultUrl: youtubeUrl } as JobStatus);
        return youtubeUrl;
    } catch (e: any) {
        updateJobStatus(workDir, { ...existingStatus, status: 'error', progress: 0, message: 'Upload failed', errorDetail: e.message } as JobStatus);
        throw e;
    }
};
