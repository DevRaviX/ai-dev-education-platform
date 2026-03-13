import { exec } from 'child_process';
import util from 'util';
import fs from 'fs';
import path from 'path';

const execPromise = util.promisify(exec);

export interface RenderResult {
    finalVideoPath: string;
}

export const renderShort = async (sceneCount: number, workDir: string, outputFilename: string): Promise<RenderResult> => {
    const ffmpegPath = process.env.FFMPEG_PATH || 'ffmpeg';
    const finalVideoPath = path.join(workDir, outputFilename);
    const sceneVideos: string[] = [];

    for (let i = 0; i < sceneCount; i++) {
        console.log(`Rendering scene ${i}...`);
        const audioPath = path.join(workDir, `scene_${i}.mp3`);
        const videoPath = path.join(workDir, `background_${i}.mp4`);
        const vttPath = path.join(workDir, `scene_${i}.vtt`);
        const outputPath = path.join(workDir, `rendered_scene_${i}.mp4`);
        
        const vttFilename = path.basename(vttPath);
        const bgInput = path.basename(videoPath);
        const audioInput = path.basename(audioPath);
        const sceneOutputFilename = path.basename(outputPath);

        // Subtitles filter syntax: filename must be escaped if it has special chars.
        // force_style must be quoted because it contains commas.
        // Subtitles filter: PrimaryColour &H[AABBGGRR] -> #FFD93D becomes &H003DD9FF&
        const subtitleStyle = "FontName=Arial,FontSize=32,PrimaryColour=&H003DD9FF&,OutlineColour=&H00000000,BorderStyle=1,Outline=3,Alignment=5";

        // Background scaling + Cinematic Zoompan
        // zoompan centered: x='iw/2-(iw/zoom)/2':y='ih/2-(ih/zoom)/2'
        let filterComplex = `[0:v]scale=1080:1920:force_original_aspect_ratio=increase,crop=1080:1920,setsar=1,zoompan=z='min(zoom+0.0015,1.5)':d=1:x='iw/2-(iw/zoom)/2':y='ih/2-(ih/zoom)/2':s=1080x1920:fps=30[bg];`;
        filterComplex += `[bg]subtitles=filename=${vttFilename}:force_style='${subtitleStyle}'[outv]`;

        // -stream_loop -1 ensures the video loops infinitely until -shortest cuts it at the audio duration
        const command = `"${ffmpegPath}" -y -stream_loop -1 -i "${bgInput}" -i "${audioInput}" -filter_complex "${filterComplex}" -map "[outv]" -map 1:a -c:v libx264 -preset fast -crf 23 -c:a aac -b:a 128k -shortest "${sceneOutputFilename}"`;

        try {
            await execPromise(command, { cwd: workDir });
            sceneVideos.push(outputPath);
        } catch (error) {
            console.error(`Error rendering scene ${i}:`, error);
            throw error;
        }
    }

    console.log("Concatenating scenes...");
    const concatListPath = path.join(workDir, 'concat_list.txt');
    const concatContent = sceneVideos.map(v => `file '${path.basename(v)}'`).join('\n');
    fs.writeFileSync(concatListPath, concatContent);

    const concatCommand = `"${ffmpegPath}" -y -f concat -safe 0 -i "concat_list.txt" -c copy "${outputFilename}"`;
    try {
        await execPromise(concatCommand, { cwd: workDir });
        console.log(`Rendering complete: ${finalVideoPath}`);
        return { finalVideoPath };
    } catch (error) {
        console.error("Error concatenating scenes:", error);
        throw error;
    }
}
