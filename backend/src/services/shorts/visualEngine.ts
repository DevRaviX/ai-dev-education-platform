import { createClient } from 'pexels';
import axios from 'axios';
import fs from 'fs';
import path from 'path';

export interface VisualOutput {
    sceneIndex: number;
    videoPath: string;
}

export const generateVisuals = async (keywords: string[], outputDir: string): Promise<VisualOutput[]> => {
    const apiKey = process.env.PEXELS_API_KEY;
    const client = apiKey && apiKey.trim() !== '' ? createClient(apiKey) : null;
    
    if (!fs.existsSync(outputDir)) {
        fs.mkdirSync(outputDir, { recursive: true });
    }
    
    const results: VisualOutput[] = [];
    
    for (let i = 0; i < keywords.length; i++) {
        let keyword = keywords[i];
        if (!keyword || keyword.trim() === '') keyword = 'technology';
        
        const videoPath = path.join(outputDir, `background_${i}.mp4`);
        let videoUrl = '';
        
        if (client) {
            try {
                // Search for portrait (9:16) videos
                const response = await client.videos.search({ 
                    query: keyword, 
                    orientation: 'portrait', 
                    per_page: 5, 
                    size: 'large' 
                });
                
                if ('videos' in response && response.videos.length > 0) {
                    // Randomly select one of the top 5 to keep shorts somewhat unique
                    const randomVideo = response.videos[Math.floor(Math.random() * response.videos.length)];
                    // Find the video file with the best quality/size for vertical
                    const hdFile = randomVideo.video_files.find(f => f.quality === 'hd' && f.height && f.width && f.height > f.width);
                    videoUrl = hdFile ? hdFile.link : randomVideo.video_files[0].link;
                } else {
                    console.log(`No videos found on Pexels for keyword: ${keyword}`);
                }
            } catch (error) {
                console.error(`Pexels API error for keyword "${keyword}":`, error);
            }
        }
        
        if (!videoUrl) {
            console.log(`Fallback: Using a generic test video for scene ${i} (keyword: ${keyword}). No PEXELS_API_KEY or search failed.`);
            // A generic placeholder video from a public reliable source
            videoUrl = 'https://www.w3schools.com/html/mov_bbb.mp4';
        }
        
        console.log(`Downloading background for scene ${i} from ${videoUrl.split('?')[0]}...`);
        await downloadFile(videoUrl, videoPath);
        results.push({
            sceneIndex: i,
            videoPath
        });
    }
    
    return results;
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
