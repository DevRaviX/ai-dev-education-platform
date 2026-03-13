import { createClient } from 'pexels';
import axios from 'axios';
import fs from 'fs';
import path from 'path';

export interface VisualOutput {
    sceneIndex: number;
    videoPath: string;
}

export const generateVisuals = async (keywords: string[], outputDir: string): Promise<VisualOutput[]> => {
    if (!fs.existsSync(outputDir)) {
        fs.mkdirSync(outputDir, { recursive: true });
    }
    
    const results: VisualOutput[] = [];
    for (let i = 0; i < keywords.length; i++) {
        results.push(await generateSingleVisual(keywords[i], outputDir, i));
    }
    
    return results;
}

export const generateSingleVisual = async (keyword: string, outputDir: string, sceneIndex: number): Promise<VisualOutput> => {
    const apiKey = process.env.PEXELS_API_KEY;
    const client = apiKey && apiKey.trim() !== '' ? createClient(apiKey) : null;
    
    const kw = keyword || 'technology';
    const videoPath = path.join(outputDir, `background_${sceneIndex}.mp4`);
    let videoUrl = '';
    
    if (client) {
        try {
            // Search for portrait (9:16) videos
            const response = await client.videos.search({ 
                query: kw, 
                orientation: 'portrait', 
                per_page: 5, 
                size: 'large' 
            });
            
            if ('videos' in response && response.videos.length > 0) {
                const randomVideo = response.videos[Math.floor(Math.random() * response.videos.length)];
                const hdFile = randomVideo.video_files.find(f => f.quality === 'hd' && f.height && f.width && f.height > f.width);
                videoUrl = hdFile ? hdFile.link : randomVideo.video_files[0].link;
            } else {
                console.log(`No videos found on Pexels for keyword: ${kw}. Trying fallback...`);
                const fallbackResponse = await client.videos.search({ 
                    query: 'abstract technology background', 
                    orientation: 'portrait', 
                    per_page: 5, 
                    size: 'large' 
                });
                if ('videos' in fallbackResponse && fallbackResponse.videos.length > 0) {
                    const randomVideo = fallbackResponse.videos[Math.floor(Math.random() * fallbackResponse.videos.length)];
                    const hdFile = randomVideo.video_files.find(f => f.quality === 'hd' && f.height && f.width && f.height > f.width);
                    videoUrl = hdFile ? hdFile.link : randomVideo.video_files[0].link;
                }
            }
        } catch (error) {
            console.error(`Pexels API error for keyword "${kw}":`, error);
        }
    }
    
    if (!videoUrl) {
        console.log(`Fallback: Using a high-quality tech video for scene ${sceneIndex} (keyword: ${kw}). No PEXELS_API_KEY or all searches failed.`);
        videoUrl = 'https://player.vimeo.com/external/370331493.sd.mp4?s=33d5483176174780bc0642f4007b8b7ed4b37358&profile_id=139&oauth2_token_id=57447761';
    }
    
    console.log(`Downloading background for scene ${sceneIndex} from ${videoUrl.split('?')[0]}...`);
    await downloadFile(videoUrl, videoPath);
    
    return {
        sceneIndex,
        videoPath
    };
}

const downloadFile = async (url: string, outputPath: string) => {
    const writer = fs.createWriteStream(outputPath);
    const response = await axios({
        url,
        method: 'GET',
        responseType: 'stream'
    });
    
    response.data.pipe(writer);
    
    return new Promise((resolve, reject) => {
        writer.on('finish', () => resolve(true));
        writer.on('error', reject);
    });
}
