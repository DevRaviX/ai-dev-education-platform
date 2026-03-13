import { google } from 'googleapis';
import fs from 'fs';

export interface YouTubeUploadInput {
  videoPath: string;
  title: string;
  description: string;
  tags: string[];
  scheduledAt?: Date;
}

export interface YouTubeUploadResult {
  videoId: string;
  youtubeUrl: string;
  status: 'uploaded' | 'scheduled' | 'skipped';
}

/**
 * Uploads a video to YouTube using the Data API v3.
 *
 * Required env vars:
 *   YOUTUBE_CLIENT_ID
 *   YOUTUBE_CLIENT_SECRET
 *   YOUTUBE_REFRESH_TOKEN
 *
 * If credentials are missing, returns a mock result so the pipeline
 * can continue even without YouTube configured.
 */
export const uploadToYouTube = async (input: YouTubeUploadInput): Promise<YouTubeUploadResult> => {
  const { videoPath, title, description, tags, scheduledAt } = input;

  // Check credentials
  const clientId = process.env.YOUTUBE_CLIENT_ID;
  const clientSecret = process.env.YOUTUBE_CLIENT_SECRET;
  const refreshToken = process.env.YOUTUBE_REFRESH_TOKEN;

  if (!clientId || !clientSecret || !refreshToken) {
    console.warn('[YouTubeUploader] No credentials configured — skipping upload (returning mock)');
    const mockId = `mock_${Date.now()}`;
    return {
      videoId: mockId,
      youtubeUrl: `https://youtube.com/shorts/${mockId}`,
      status: 'skipped',
    };
  }

  const auth = new google.auth.OAuth2(clientId, clientSecret);
  auth.setCredentials({ refresh_token: refreshToken });

  const youtube = google.youtube({ version: 'v3', auth });

  const isScheduled = scheduledAt && scheduledAt > new Date();
  const privacyStatus = isScheduled ? 'private' : 'public';

  const requestBody: any = {
    snippet: {
      title: title.substring(0, 100),
      description: description.substring(0, 5000),
      tags: tags.slice(0, 15),
      categoryId: '27', // Education
      defaultLanguage: 'en',
    },
    status: {
      privacyStatus,
      selfDeclaredMadeForKids: false,
    },
  };

  if (isScheduled) {
    requestBody.status.publishAt = scheduledAt.toISOString();
  }

  try {
    const response = await youtube.videos.insert({
      part: ['snippet', 'status'],
      requestBody,
      media: {
        body: fs.createReadStream(videoPath),
        mimeType: 'video/mp4',
      },
    });

    const videoId = response.data.id!;
    return {
      videoId,
      youtubeUrl: `https://youtube.com/shorts/${videoId}`,
      status: isScheduled ? 'scheduled' : 'uploaded',
    };
  } catch (err: any) {
    console.error('[YouTubeUploader] Upload failed:', err.message);
    throw new Error(`YouTube upload failed: ${err.message}`);
  }
};

/**
 * Schedules future upload times for batch publishing.
 * Returns an array of Date objects spread across the day.
 */
export const schedulePublishTimes = (count: number, startHour = 9): Date[] => {
  const times: Date[] = [];
  const intervalHours = 24 / Math.max(count, 1);
  for (let i = 0; i < count; i++) {
    const d = new Date();
    d.setDate(d.getDate() + 1);
    d.setHours(startHour + Math.round(i * intervalHours), 0, 0, 0);
    times.push(d);
  }
  return times;
};
