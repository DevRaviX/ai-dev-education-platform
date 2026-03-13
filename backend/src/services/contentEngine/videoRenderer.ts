import { exec } from 'child_process';
import { promisify } from 'util';
import path from 'path';
import fs from 'fs';
import os from 'os';
import { createCanvas } from 'canvas';

const execAsync = promisify(exec);


export interface VideoRenderInput {
  script: string;
  title: string;
  code: string;
  outputPath?: string;
}

export interface VideoRenderResult {
  videoPath: string;
  durationSeconds: number;
  srtPath: string;
}

/**
 * Checks if edge-tts is installed.
 */
export const checkEdgeTTS = async (): Promise<boolean> => {
  try {
    await execAsync('edge-tts --version');
    return true;
  } catch {
    return false;
  }
};

/**
 * Checks if ffmpeg is installed.
 */
export const checkFFmpeg = async (): Promise<boolean> => {
  try {
    await execAsync('ffmpeg -version');
    return true;
  } catch {
    return false;
  }
};

/**
 * Generates voice audio using edge-tts.
 * Falls back to a placeholder if edge-tts is not installed.
 */
/**
 * Generates voice audio using edge-tts.
 * Returns the audio duration in seconds.
 */
export const generateVoice = async (text: string, outputPath: string): Promise<number> => {
  const hasEdgeTTS = await checkEdgeTTS();
  if (!hasEdgeTTS) {
    console.warn('[VideoRenderer] edge-tts not installed. Skipping voice.');
    return 60; // Fallback duration
  }

  const voice = process.env.TTS_VOICE || 'en-US-GuyNeural';
  const rate = process.env.TTS_RATE || '+15%';
  
  // Clean text for TTS
  const cleanText = text.replace(/"/g, "'").replace(/\n/g, ' ');
  await execAsync(`edge-tts --voice "${voice}" --rate "${rate}" --text "${cleanText}" --write-media "${outputPath}"`);
  
  // Get audio duration
  try {
    const { stdout } = await execAsync(`ffprobe -v error -show_entries format=duration -of default=noprint_wrappers=1:nokey=1 "${outputPath}"`);
    return parseFloat(stdout.trim());
  } catch (err) {
    console.error('Failed to get audio duration', err);
    return 60; // fallback
  }
};

/**
 * Downloads an AI generated image for the background from Pollinations.ai
 */
const downloadAIBackground = async (topic: string, outputPath: string): Promise<string> => {
  const prompt = encodeURIComponent(`cyberpunk coding programming development tech background, ${topic}, dark aesthetic, neon accents, high resolution, 9:16 aspect ratio`);
  const url = `https://image.pollinations.ai/prompt/${prompt}?width=1080&height=1920&nologo=true`;
  
  try {
    const response = await fetch(url);
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const buffer = await response.arrayBuffer();
    fs.writeFileSync(outputPath, Buffer.from(buffer));
    return outputPath;
  } catch (err) {
    console.error('[VideoRenderer] Failed to download AI background:', err);
    // Fallback simple dark gradient image using ffmpeg if download fails
    await execAsync(`ffmpeg -y -f lavfi -i "color=c=0x0a0e1a:size=1080x1920" -frames:v 1 "${outputPath}"`);
    return outputPath;
  }
};

/**
 * Renders a Fully AI Shorts video using ffmpeg:
 *  1. Download AI background image based on topic
 *  2. Apply Ken Burns zoompan animation
 *  3. Generate voice audio and get exact duration
 *  4. Generate dynamic Hormozi/TikTok style animated captions synced to audio
 *  5. Export 1080x1920 MP4
 */
export const renderShortsVideo = async (input: VideoRenderInput): Promise<VideoRenderResult> => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'devai-'));
  const audioPath = path.join(tmpDir, 'voice.mp3');
  const bgImagePath = path.join(tmpDir, 'bg.jpg');
  const srtPath = path.join(tmpDir, 'captions.srt'); // Still generated for metadata
  const outputPath = input.outputPath || path.join(tmpDir, 'shorts.mp4');

  const hasFFmpeg = await checkFFmpeg();

  if (!hasFFmpeg) {
    const placeholderPath = path.join(tmpDir, 'video_placeholder.txt');
    fs.writeFileSync(placeholderPath, `[VIDEO RENDER PLACEHOLDER]\nInstall ffmpeg to render.\nScript: ${input.script}`);
    return { videoPath: placeholderPath, durationSeconds: 60, srtPath };
  }

  // 1. Generate Voice & get duration
  console.log('[VideoRenderer] Generating AI Voice...');
  const durationSecs = Math.ceil(await generateVoice(input.script, audioPath));

  // 2. Fetch AI Background
  console.log('[VideoRenderer] Fetching AI Background...');
  await downloadAIBackground(input.title, bgImagePath);

  // 3. Prepare Captions & Generate Text Image Overlays
  console.log('[VideoRenderer] Building Caption Images...');
  const segments = buildCaptionSegments(input.script, durationSecs);
  
  // Save SRT for YouTube metadata
  const srtContent = generateSRTFile(segments);
  fs.writeFileSync(srtPath, srtContent);

  // Generate transparent PNG for each text segment
  const textImagePaths: string[] = [];
  for (let i = 0; i < segments.length; i++) {
    const pngPath = path.join(tmpDir, `text_${i}.png`);
    generateTextImage(segments[i].word, pngPath);
    textImagePaths.push(pngPath);
  }

  // Build FFmpeg complex filter using generated text overlay images
  let filterComplex = `[0:v]zoompan=z='min(zoom+0.0015,1.5)':d=30*${durationSecs}:s=1080x1920[v_pan];`;
  filterComplex += `[v_pan]format=yuv420p [v_base];`;
  
  // Chain text overlays
  let textChain = '[v_base]';
  segments.forEach((seg, i) => {
    const imgIndex = i + 2; // Input 0 is bg, Input 1 is audio, Text images start from 2
    const outPad = `[txt${i}]`;
    // Overlay the text image centered between the start/end timestamps
    const overlay = `[${imgIndex}:v]overlay=(main_w-overlay_w)/2:(main_h-overlay_h)/2:enable='between(t,${seg.startSec},${seg.endSec})'`;
    filterComplex += `${textChain}${overlay}${outPad};`;
    textChain = outPad;
  });

  // Remove trailing semicolon
  filterComplex = filterComplex.slice(0, -1).replace(new RegExp(`\\[txt${segments.length-1}\\];$`), `[txt${segments.length-1}]`);

  // 4. Render Final Video
  console.log('[VideoRenderer] Rendering Video with FFmpeg...');
  
  // Add all text images as inputs
  const textInputArgs = textImagePaths.map(p => `-i "${p}"`).join(' ');
  
  const ffmpegCmd = [
    'ffmpeg -y',
    `-loop 1 -i "${bgImagePath}"`,            // Input 0: Image
    `-i "${audioPath}"`,                      // Input 1: Audio
    textInputArgs,                            // Inputs 2 to N: Text Images
    '-filter_complex', `"${filterComplex}"`,  // Apply Zoom + Captions
    `-map "${textChain}"`,                    // Video output
    '-map 1:a',                               // Audio output
    '-c:v libx26x -preset veryfast -crf 23',  // H.264
    '-c:a aac -b:a 128k',                     // AAC audio
    `-t ${durationSecs}`,                     // Limit duration
    '-pix_fmt yuv420p',
    `"${outputPath}"`,
  ].join(' ').replace('libx26x', 'libx264');

  try {
    await execAsync(ffmpegCmd, { timeout: 300000 }); // 5 min timeout
    console.log('[VideoRenderer] Render Complete:', outputPath);
  } catch (err: any) {
    console.error('[VideoRenderer] ffmpeg error:', err.message);
    const placeholderPath = path.join(tmpDir, 'video_placeholder.txt');
    fs.writeFileSync(placeholderPath, `Render failed: ${err.message}`);
    return { videoPath: placeholderPath, durationSeconds: durationSecs, srtPath };
  }

  return { videoPath: outputPath, durationSeconds: durationSecs, srtPath };
};

interface CaptionSegment {
  word: string;
  startSec: number;
  endSec: number;
}

/**
 * Splits script into 2-4 word sentence fragments and estimates their timestamps.
 * A real pipeline would use Whisper AI here, but we are estimating based on speech rate.
 */
const buildCaptionSegments = (script: string, totalDurationSecs: number): CaptionSegment[] => {
  // Clean tags
  const cleanScript = script.replace(/\[.*?\]/g, '').trim();
  const words = cleanScript.split(/\s+/).filter(w => w.length > 0);
  
  const segments: CaptionSegment[] = [];
  const wordsPerSegment = 3;
  
  // Calculate average time per word based on total duration
  const timePerWord = totalDurationSecs / Math.max(words.length, 1);
  
  for (let i = 0; i < words.length; i += wordsPerSegment) {
    const chunkWords = words.slice(i, i + wordsPerSegment);
    const startSec = i * timePerWord;
    const endSec = (i + chunkWords.length) * timePerWord;
    
    segments.push({
      word: chunkWords.join(' '),
      startSec,
      endSec
    });
  }
  
  return segments;
};

const generateSRTFile = (segments: CaptionSegment[]): string => {
  return segments.map((seg, i) => {
    return `${i + 1}\n${formatSRTTime(seg.startSec)} --> ${formatSRTTime(seg.endSec)}\n${seg.word}\n\n`;
  }).join('');
};

const formatSRTTime = (seconds: number): string => {
  const date = new Date(seconds * 1000);
  const hh = String(date.getUTCHours()).padStart(2, '0');
  const mm = String(date.getUTCMinutes()).padStart(2, '0');
  const ss = String(date.getUTCSeconds()).padStart(2, '0');
  const ms = String(date.getUTCMilliseconds()).padStart(3, '0');
  return `${hh}:${mm}:${ss},${ms}`;
};

/**
 * Generates a transparent PNG image with centered styled text
 * used as an overlay in FFmpeg since drawtext isn't available.
 */
const generateTextImage = (text: string, outputPath: string) => {
  // 1080px width to match video, height 300px for text area
  const width = 1080;
  const height = 400;
  const canvas = createCanvas(width, height);
  const ctx = canvas.getContext('2d');

  // Text settings
  const fontSize = 72;
  ctx.font = `bold ${fontSize}px sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  // Draw translucent dark box behind text for readability
  const metrics = ctx.measureText(text);
  const padding = 40;
  const boxWidth = metrics.width + padding * 2;
  const boxHeight = fontSize + padding;
  const boxX = (width - boxWidth) / 2;
  const boxY = (height - boxHeight) / 2;

  // Use a slightly more organic shadow/glow instead of a solid box
  ctx.fillStyle = 'rgba(0, 0, 0, 0.8)';
  ctx.fillRect(boxX, boxY, boxWidth, boxHeight);

  // Draw text with a strong outline/glow for premium feel
  ctx.lineWidth = 6;
  ctx.strokeStyle = 'black';
  ctx.strokeText(text, width / 2, height / 2);
  
  ctx.fillStyle = 'white';
  ctx.fillText(text, width / 2, height / 2);

  // Write to PNG
  const buffer = canvas.toBuffer('image/png');
  fs.writeFileSync(outputPath, buffer);
};
