import path from 'path';
import fs from 'fs';
import { generateShortsScript } from '../services/shorts/scriptEngine';
import { generateAudioFiles } from '../services/shorts/audioEngine';
import { generateVisuals } from '../services/shorts/visualEngine';
import { renderShort, renderDraftPreview, CaptionStyleConfig } from '../services/shorts/renderEngine';
import { uploadToYouTube } from '../services/youtubeService';
import { ScriptOutput } from '../services/shorts/scriptEngine';

export interface JobStatus {
    status: 'pending' | 'audio_gen' | 'visuals_gen' | 'rendering' | 'uploading' | 'completed' | 'error';
    progress: number;
    message: string;
    topic?: string;
    scriptTitle?: string;
    createdAt?: number;
    resultUrl?: string; // For YouTube
    videoUrl?: string; // For local preview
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
    } = {}
): Promise<string | { videoPath: string, videoUrl: string }> => {
    // 1. Setup workspace
    const jobId = providedJobId || `job_${Date.now()}`;
    const workDir = path.join(process.cwd(), 'temp_shorts_jobs', jobId);
    if (!fs.existsSync(workDir)) fs.mkdirSync(workDir, { recursive: true });

    const baseStatus: Partial<JobStatus> = {
        topic,
        scriptTitle: providedScript?.title || 'Generating...',
        createdAt: Date.now()
    };

    updateJobStatus(workDir, { ...baseStatus, status: 'pending', progress: 0, message: 'Starting job...' } as JobStatus);

    try {
        console.log(`[ShortsWorker] Starting job for topic: ${topic}`);

        // 2. Generate Script (or use provided)
        let script = providedScript;
        if (!script) {
            console.log(`[ShortsWorker ${jobId}] Generating script...`);
            updateJobStatus(workDir, { ...baseStatus, status: 'pending', progress: 10, message: 'Generating script...' } as JobStatus);
            script = await generateShortsScript(topic);
            baseStatus.scriptTitle = script.title;
        }

        // 3. Audio & Subtitles
        console.log(`[ShortsWorker ${jobId}] Generating audio and subtitles...`);
        updateJobStatus(workDir, { ...baseStatus, status: 'audio_gen', progress: 25, message: 'Synthesizing voiceovers...' } as JobStatus);
        const audioResults = await generateAudioFiles(script, workDir);

        // 4. Background Visuals
        console.log(`[ShortsWorker ${jobId}] Fetching background visuals...`);
        updateJobStatus(workDir, { ...baseStatus, status: 'visuals_gen', progress: 50, message: 'Finding background videos...' } as JobStatus);
        const keywords = audioResults.map(a => a.keyword);
        await generateVisuals(keywords, workDir);

        // 5. Render Video
        console.log(`[ShortsWorker ${jobId}] Rendering final video...`);
        updateJobStatus(workDir, { ...baseStatus, status: 'rendering', progress: 75, message: 'Compositing final video...' } as JobStatus);
        const renderResult = await renderShort(
            audioResults.length, workDir, 'automated_short.mp4',
            options.style || 'premium',
            options.captionStyle
        );
        const localVideoUrl = `http://localhost:${process.env.PORT || 3001}/public/temp_shorts/${jobId}/automated_short.mp4`;

        if (options.skipUpload) {
            console.log(`[ShortsWorker ${jobId}] Render complete. Skipping YouTube upload as requested.`);
            updateJobStatus(workDir, { ...baseStatus, status: 'completed', progress: 100, message: 'Render complete!', videoUrl: localVideoUrl } as JobStatus);
            return { videoPath: renderResult.finalVideoPath, videoUrl: localVideoUrl };
        }

        // 6. Upload to YouTube
        console.log(`[ShortsWorker ${jobId}] Uploading to YouTube...`);
        updateJobStatus(workDir, { ...baseStatus, status: 'uploading', progress: 90, message: 'Uploading to YouTube...' } as JobStatus);
        const youtubeUrl = await uploadToYouTube({
            videoPath: renderResult.finalVideoPath,
            title: `${script.title} #shorts #coding #ai`,
            description: `${script.hooks[0].text}\n\n${script.body.map((b: any) => b.text).join('\n')}\n\n#shorts #technology #automation #aitips`,
            tags: ['shorts', 'coding', 'ai', 'facts', 'technology'],
            privacyStatus: 'public'
        });

        console.log(`[ShortsWorker ${jobId}] Job completed! YouTube URL: ${youtubeUrl}`);
        updateJobStatus(workDir, { ...baseStatus, status: 'completed', progress: 100, message: 'Done!', resultUrl: youtubeUrl, videoUrl: localVideoUrl } as JobStatus);
        
        return youtubeUrl;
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
