import fs from 'fs';
import path from 'path';
import { ScriptOutput, ContentScene } from './scriptEngine';
import { createTTSProvider, TTSProvider } from '../providers/tts/ttsProvider';

export interface AudioOutput {
    sceneIndex: number;
    audioPath: string;
    vttPath: string;
    keyword: string;
    text: string;
}

// Initialize TTS provider via factory (swappable via TTS_PROVIDER env var)
const ttsProvider: TTSProvider = createTTSProvider();

export const generateAudioFiles = async (script: ScriptOutput, outputDir: string): Promise<AudioOutput[]> => {
    const voice = process.env.TTS_VOICE || 'en-US-GuyNeural';
    const rate = process.env.TTS_RATE || '+15%'; 
    
    if (!fs.existsSync(outputDir)) {
        fs.mkdirSync(outputDir, { recursive: true });
    }
    
    const selectedHook = script.hooks[0]; // Default to first hook for now
    const scenes: ContentScene[] = [selectedHook, ...script.body, script.cta].filter(Boolean);
    const results: AudioOutput[] = [];
    
    for (let i = 0; i < scenes.length; i++) {
        const scene = scenes[i];
        const audioPath = path.join(outputDir, `scene_${i}.mp3`);
        const vttPath = path.join(outputDir, `scene_${i}.vtt`);
        
        try {
            console.log(`[AudioEngine] Generating audio for scene ${i} via ${ttsProvider.name}...`);
            await ttsProvider.synthesize(scene.text, audioPath, vttPath, { voice, rate });
            results.push({
                sceneIndex: i,
                audioPath,
                vttPath,
                keyword: scene.keyword,
                text: scene.text
            });
        } catch (error) {
            console.error(`Error generating audio for scene ${i}:`, error);
            throw error;
        }
    }
    
    return results;
}
