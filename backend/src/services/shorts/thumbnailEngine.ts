import sharp from 'sharp';
import { exec } from 'child_process';
import util from 'util';
import path from 'path';
import fs from 'fs';

const execPromise = util.promisify(exec);

export const generateThumbnail = async (
    videoPath: string, 
    hookText: string, 
    outputPath: string,
    workDir: string
): Promise<string> => {
    console.log(`[ThumbnailEngine] Generating thumbnail for ${videoPath}`);
    
    // Step 1: Extract the first frame using FFmpeg (at 1 second mark)
    const framePath = path.join(workDir, `thumb_frame_${Date.now()}.jpg`);
    try {
        await execPromise(`ffmpeg -y -i "${videoPath}" -ss 00:00:01.000 -vframes 1 "${framePath}"`);
    } catch (e: any) {
        console.error('[ThumbnailEngine] Failed to extract frame:', e.message);
        throw e;
    }

    // Wrap the text into multiple lines so it doesn't overflow
    const words = hookText.split(' ');
    let lines = [];
    let currentLine = '';
    for (const word of words) {
        if ((currentLine + word).length > 18) {
            lines.push(currentLine.trim());
            currentLine = word + ' ';
        } else {
            currentLine += word + ' ';
        }
    }
    if (currentLine) {
        lines.push(currentLine.trim());
    }

    // Keep only the first 3 lines to fit nicely
    lines = lines.slice(0, 3);

    // Step 2: Build an SVG overlay for the text with a background gradient
    const width = 1080;
    const height = 1920;
    
    const svgText = `
        <svg width="${width}" height="${height}">
            <!-- Dark gradient at the bottom for text readability -->
            <defs>
                <linearGradient id="grad1" x1="0%" y1="0%" x2="0%" y2="100%">
                    <stop offset="50%" style="stop-color:rgba(0,0,0,0)" />
                    <stop offset="100%" style="stop-color:rgba(0,0,0,0.8)" />
                </linearGradient>
            </defs>
            <rect width="${width}" height="${height}" fill="url(#grad1)" />
            
            <text x="50%" y="70%" font-family="Arial, sans-serif" font-weight="900" font-size="90" fill="#FFE500" text-anchor="middle" stroke="black" stroke-width="15" paint-order="stroke fill">
                ${lines.map((line, index) => `<tspan x="50%" dy="${index === 0 ? 0 : 100}">${line}</tspan>`).join('')}
            </text>
            <text x="50%" y="70%" font-family="Arial, sans-serif" font-weight="900" font-size="90" fill="#FFE500" text-anchor="middle">
                ${lines.map((line, index) => `<tspan x="50%" dy="${index === 0 ? 0 : 100}">${line}</tspan>`).join('')}
            </text>
        </svg>
    `;

    // Step 3: Composite the frame with the SVG text
    try {
        await sharp(framePath)
            .resize(width, height, { fit: 'cover' })
            .composite([
                {
                    input: Buffer.from(svgText),
                    top: 0,
                    left: 0,
                }
            ])
            .toFile(outputPath);
            
        console.log(`[ThumbnailEngine] Thumbnail generated at ${outputPath}`);
    } catch (e: any) {
        console.error('[ThumbnailEngine] Sharp composition failed:', e.message);
        throw e;
    } finally {
        // Cleanup the temporary raw frame
        if (fs.existsSync(framePath)) {
            fs.unlinkSync(framePath);
        }
    }

    return outputPath;
};
