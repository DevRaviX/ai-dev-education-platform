import { exec } from 'child_process';
import util from 'util';
import fs from 'fs';
import path from 'path';

const execPromise = util.promisify(exec);

export interface CaptionStyleConfig {
    fontFamily?: string;
    fontSize?: number;
    primaryColor?: string;   // hex e.g. '#FFFFFF'
    outlineColor?: string;   // hex e.g. '#000000'
    outlineWidth?: number;
    shadow?: number;
    alignment?: number;      // 2=bottom-center, 5=middle, 8=top-center
    marginBottom?: number;
}

export interface RenderResult {
    finalVideoPath: string;
}

// Convert hex color (#RRGGBB) to ASS color (&H00BBGGRR&)
const hexToASS = (hex: string): string => {
    const clean = hex.replace('#', '');
    if (clean.length !== 6) return '&H00FFFFFF&';
    const r = clean.substring(0, 2);
    const g = clean.substring(2, 4);
    const b = clean.substring(4, 6);
    return `&H00${b}${g}${r}&`;
};

// Build dynamic ASS force_style string from config
const buildSubtitleStyle = (config?: CaptionStyleConfig, preset?: 'classic' | 'premium'): string => {
    // If a full custom config is provided, use it
    if (config) {
        const font = config.fontFamily || 'Arial';
        const size = config.fontSize || 32;
        const primary = hexToASS(config.primaryColor || '#FFFFFF');
        const outline = hexToASS(config.outlineColor || '#000000');
        const outlineW = config.outlineWidth ?? 4;
        const shadowVal = config.shadow ?? 0;
        const align = config.alignment ?? 2;
        const marginV = align === 5 ? 0 : (config.marginBottom ?? 120);
        const marginH = 60; // Horizontal margin to prevent text touching edges
        return `FontName=${font},FontSize=${size},PrimaryColour=${primary},OutlineColour=${outline},BorderStyle=1,Outline=${outlineW},Shadow=${shadowVal},Alignment=${align},MarginV=${marginV},MarginL=${marginH},MarginR=${marginH}`;
    }

    // Otherwise use presets
    const styles: Record<string, string> = {
        premium: "FontName=Arial,FontSize=32,PrimaryColour=&H00FFFFFF&,OutlineColour=&H00000000,BorderStyle=1,Outline=4,Alignment=2,MarginV=120,MarginL=60,MarginR=60",
        classic: "FontName=Arial,FontSize=32,PrimaryColour=&H003DD9FF&,OutlineColour=&H00000000,BorderStyle=1,Outline=3,Alignment=5,MarginV=0,MarginL=60,MarginR=60"
    };
    return styles[preset || 'premium'] || styles.premium;
};

export const renderShort = async (
    sceneCount: number, workDir: string, outputFilename: string, 
    style: 'classic' | 'premium' = 'premium',
    customStyle?: CaptionStyleConfig,
    hookFilenamePrefix: string = 'scene'
): Promise<RenderResult> => {
    const sceneVideos: string[] = [];

    for (let i = 0; i < sceneCount; i++) {
        // Use custom prefix for the first scene (the hook)
        const prefix = i === 0 ? hookFilenamePrefix : 'scene';
        const scenePath = await renderScene(i, workDir, style, customStyle, prefix);
        sceneVideos.push(scenePath);
    }

    const finalVideoPath = await renderFinalVideo(sceneVideos, workDir, outputFilename);
    return { finalVideoPath };
}

export const renderScene = async (
    sceneIndex: number, workDir: string, 
    style: 'classic' | 'premium' = 'premium',
    customStyle?: CaptionStyleConfig,
    filenamePrefix: string = 'scene'
): Promise<string> => {
    const ffmpegPath = process.env.FFMPEG_PATH || 'ffmpeg';
    const audioPath = path.join(workDir, `${filenamePrefix}_${sceneIndex}.mp3`);
    const videoPath = path.join(workDir, `background_${filenamePrefix === 'scene' ? '' : filenamePrefix + '_'}${sceneIndex}.mp4`);
    const vttPath = path.join(workDir, `${filenamePrefix}_${sceneIndex}.vtt`);
    const outputPath = path.join(workDir, `rendered_${filenamePrefix}_${sceneIndex}.mp4`);
    
    const vttFilename = path.basename(vttPath);
    const bgInput = path.basename(videoPath);
    const audioInput = path.basename(audioPath);
    const sceneOutputFilename = path.basename(outputPath);

    const subtitleStyle = buildSubtitleStyle(customStyle, style);

    console.log(`Rendering scene ${sceneIndex} (Prefix: ${filenamePrefix}) [Style: ${customStyle ? 'custom' : style}]...`);

    let filterComplex = `[0:v]scale=1080:1920:force_original_aspect_ratio=increase,crop=1080:1920,setsar=1,zoompan=z='min(zoom+0.0015,1.5)':d=1:x='iw/2-(iw/zoom)/2':y='ih/2-(ih/zoom)/2':s=1080x1920:fps=30[bg];`;
    filterComplex += `[bg]subtitles=filename=${vttFilename}:force_style='${subtitleStyle}'[outv]`;

    const command = `"${ffmpegPath}" -y -stream_loop -1 -i "${bgInput}" -i "${audioInput}" -filter_complex "${filterComplex}" -map "[outv]" -map 1:a -c:v libx264 -preset fast -crf 23 -c:a aac -b:a 128k -shortest "${sceneOutputFilename}"`;

    await execPromise(command, { cwd: workDir });
    return outputPath;
}

/**
 * Draft Preview Render — ultrafast, low-res, first 2 scenes only.
 * Produces output in ~2-3 seconds vs ~30s for full render.
 */
export const renderDraftPreview = async (
    sceneCount: number, workDir: string,
    style: 'classic' | 'premium' = 'premium',
    customStyle?: CaptionStyleConfig
): Promise<RenderResult> => {
    const ffmpegPath = process.env.FFMPEG_PATH || 'ffmpeg';
    const previewSceneCount = Math.min(sceneCount, 2); // First 2 scenes only
    const sceneVideos: string[] = [];

    const subtitleStyle = buildSubtitleStyle(customStyle, style);

    for (let i = 0; i < previewSceneCount; i++) {
        const audioPath = path.join(workDir, `scene_${i}.mp3`);
        const videoPath = path.join(workDir, `background_${i}.mp4`);
        const vttPath = path.join(workDir, `scene_${i}.vtt`);
        const outputPath = path.join(workDir, `preview_scene_${i}.mp4`);

        const vttFilename = path.basename(vttPath);
        const bgInput = path.basename(videoPath);
        const audioInput = path.basename(audioPath);
        const sceneOutputFilename = path.basename(outputPath);

        // Low-res, no zoompan, ultrafast preset, high CRF
        let filterComplex = `[0:v]scale=360:640:force_original_aspect_ratio=increase,crop=360:640,setsar=1[bg];`;
        filterComplex += `[bg]subtitles=filename=${vttFilename}:force_style='${subtitleStyle}'[outv]`;

        const command = `"${ffmpegPath}" -y -stream_loop -1 -i "${bgInput}" -i "${audioInput}" -filter_complex "${filterComplex}" -map "[outv]" -map 1:a -c:v libx264 -preset ultrafast -crf 40 -c:a aac -b:a 64k -shortest "${sceneOutputFilename}"`;

        console.log(`[DraftPreview] Rendering preview scene ${i}...`);
        await execPromise(command, { cwd: workDir });
        sceneVideos.push(outputPath);
    }

    const finalVideoPath = await renderFinalVideo(sceneVideos, workDir, 'draft_preview.mp4');
    return { finalVideoPath };
};

export const renderFinalVideo = async (sceneVideos: string[], workDir: string, outputFilename: string): Promise<string> => {
    const ffmpegPath = process.env.FFMPEG_PATH || 'ffmpeg';
    const finalVideoPath = path.join(workDir, outputFilename);
    
    console.log("Concatenating scenes...");
    const concatListPath = path.join(workDir, 'concat_list.txt');
    const concatContent = sceneVideos.map(v => `file '${path.basename(v)}'`).join('\n');
    fs.writeFileSync(concatListPath, concatContent);

    const concatCommand = `"${ffmpegPath}" -y -f concat -safe 0 -i "concat_list.txt" -c copy "${outputFilename}"`;
    await execPromise(concatCommand, { cwd: workDir });
    
    console.log(`Rendering complete: ${finalVideoPath}`);
    return finalVideoPath;
}
