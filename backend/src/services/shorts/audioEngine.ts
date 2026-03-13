import { exec } from 'child_process';
import util from 'util';
import fs from 'fs';
import path from 'path';
import { ScriptOutput, ContentScene } from './scriptEngine';

const execPromise = util.promisify(exec);

export interface AudioOutput {
    sceneIndex: number;
    audioPath: string;
    vttPath: string;
    keyword: string;
    text: string;
}

export const generateAudioFiles = async (script: ScriptOutput, outputDir: string): Promise<AudioOutput[]> => {
    // Determine voice and rate from env variables, or use defaults for fast-paced shorts
    const voice = process.env.TTS_VOICE || 'en-US-GuyNeural';
    const rate = process.env.TTS_RATE || '+15%'; 
    
    // Create output dir if not exists
    if (!fs.existsSync(outputDir)) {
        fs.mkdirSync(outputDir, { recursive: true });
    }
    
    const scenes: ContentScene[] = [script.hook, ...script.body, script.cta].filter(Boolean);
    const results: AudioOutput[] = [];
    
    for (let i = 0; i < scenes.length; i++) {
        const scene = scenes[i];
        const audioPath = path.join(outputDir, `scene_${i}.mp3`);
        const vttPath = path.join(outputDir, `scene_${i}.vtt`);
        
        // Safely escape the text for shell execution
        const escapedText = scene.text.replace(/"/g, '\\"');
        
        // We use edge-tts to generate both the speech MP3 and the corresponding VTT subtitles
        const command = `edge-tts --text "${escapedText}" --write-media "${audioPath}" --write-subtitles "${vttPath}" --words-in-cue 1 --voice ${voice} --rate=${rate}`;
        
        try {
            console.log(`Generating audio for scene ${i}...`);
            await execPromise(command);
            results.push({
                sceneIndex: i,
                audioPath,
                vttPath,
                keyword: scene.keyword,
                text: scene.text
            });
        } catch (error) {
            console.warn(`Initial edge-tts command failed with --words-in-cue. Trying without it for scene ${i}...`);
            try {
                // Fallback to older edge-tts syntax if --words-in-cue is not supported
                const fallbackCommand = `edge-tts --text "${escapedText}" --write-media "${audioPath}" --write-subtitles "${vttPath}" --voice ${voice} --rate=${rate}`;
                await execPromise(fallbackCommand);
                results.push({
                    sceneIndex: i,
                    audioPath,
                    vttPath,
                    keyword: scene.keyword,
                    text: scene.text
                });
            } catch (fallbackError) {
                 console.error(`Error generating audio for scene ${i}:`, fallbackError);
                 throw fallbackError;
            }
        }
    }
    
    return results;
}
