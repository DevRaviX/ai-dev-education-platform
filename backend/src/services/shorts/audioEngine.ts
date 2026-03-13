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

export const generateSceneAudio = async (
    scene: ContentScene, 
    outputDir: string, 
    sceneIndex: number, 
    filenamePrefix: string = 'scene'
): Promise<AudioOutput> => {
    const voice = process.env.TTS_VOICE || 'en-US-GuyNeural';
    const rate = process.env.TTS_RATE || '+15%'; 
    
    const audioPath = path.join(outputDir, `${filenamePrefix}_${sceneIndex}.mp3`);
    const vttPath = path.join(outputDir, `${filenamePrefix}_${sceneIndex}.vtt`);
    
    console.log(`[AudioEngine] Generating audio for ${filenamePrefix} ${sceneIndex} via ${ttsProvider.name}...`);
    await ttsProvider.synthesize(scene.text, audioPath, vttPath, { voice, rate });
    
    return {
        sceneIndex,
        audioPath,
        vttPath,
        keyword: scene.keyword,
        text: scene.text
    };
};

export const generateAudioFiles = async (script: ScriptOutput, outputDir: string): Promise<AudioOutput[]> => {
    if (!fs.existsSync(outputDir)) {
        fs.mkdirSync(outputDir, { recursive: true });
    }
    
    const selectedHook = script.hooks[0]; // Default to first hook for now
    const scenes: ContentScene[] = [selectedHook, ...script.body, script.cta].filter(Boolean);
    const results: AudioOutput[] = [];
    
    for (let i = 0; i < scenes.length; i++) {
        try {
            const result = await generateSceneAudio(scenes[i], outputDir, i);
            results.push(result);
        } catch (error) {
            console.error(`Error generating audio for scene ${i}:`, error);
            throw error;
        }
    }
    
    return results;
}
