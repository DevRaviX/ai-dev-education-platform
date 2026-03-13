import { google } from 'googleapis';
import fs from 'fs';
import dotenv from 'dotenv';

dotenv.config();

const OAuth2 = google.auth.OAuth2;

export interface YouTubeUploadParams {
    videoPath: string;
    title: string;
    description: string;
    tags?: string[];
    privacyStatus?: 'public' | 'private' | 'unlisted';
    thumbnailPath?: string;
}

export const uploadToYouTube = async (params: YouTubeUploadParams): Promise<string> => {
    const clientId = process.env.YOUTUBE_CLIENT_ID;
    const clientSecret = process.env.YOUTUBE_CLIENT_SECRET;
    const refreshToken = process.env.YOUTUBE_REFRESH_TOKEN;

    if (!clientId || !clientSecret || !refreshToken || clientId === 'mock') {
        console.warn('YouTube credentials not fully configured. Skipping actual upload.');
        return 'mock-youtube-url';
    }

    const oauth2Client = new OAuth2(clientId, clientSecret, 'http://localhost:3000/oauth2callback');
    oauth2Client.setCredentials({ refresh_token: refreshToken });

    const youtube = google.youtube({
        version: 'v3',
        auth: oauth2Client,
    });

    console.log(`Starting YouTube upload: ${params.title}`);

    try {
        const response = await youtube.videos.insert({
            part: ['snippet', 'status'],
            requestBody: {
                snippet: {
                    title: params.title,
                    description: params.description,
                    tags: params.tags || ['shorts', 'coding', 'ai'],
                    categoryId: '27', // Education
                },
                status: {
                    privacyStatus: params.privacyStatus || 'public',
                    selfDeclaredMadeForKids: false,
                },
            },
            media: {
                body: fs.createReadStream(params.videoPath),
            },
        });

        const videoId = response.data.id;
        console.log(`Upload successful! Video ID: ${videoId}`);

        if (params.thumbnailPath && videoId) {
            try {
                console.log(`Uploading thumbnail for video ${videoId}...`);
                await youtube.thumbnails.set({
                    videoId: videoId,
                    media: {
                        body: fs.createReadStream(params.thumbnailPath)
                    }
                });
                console.log(`Thumbnail upload successful!`);
            } catch (thumbError: any) {
                console.error(`Thumbnail upload failed for video ${videoId}:`, thumbError.message);
                // We don't throw here, because the video upload already succeeded.
            }
        }

        return `https://www.youtube.com/shorts/${videoId}`;
    } catch (error) {
        console.error('Error uploading to YouTube:', error);
        throw error;
    }
};
