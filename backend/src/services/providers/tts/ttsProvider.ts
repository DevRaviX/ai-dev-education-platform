/**
 * TTS Provider Abstraction
 * 
 * Supports swapping between Edge-TTS (default), Coqui TTS (future),
 * ElevenLabs (future) via TTS_PROVIDER env variable.
 */
import { exec } from 'child_process';
import util from 'util';
import dotenv from 'dotenv';
dotenv.config();

const execPromise = util.promisify(exec);

export interface TTSOptions {
    voice?: string;
    rate?: string;
}

export interface TTSProvider {
    name: string;
    synthesize(text: string, audioPath: string, vttPath: string, options?: TTSOptions): Promise<void>;
}

// ─── Edge-TTS Provider (Default) ─────────────────────────────
export class EdgeTTSProvider implements TTSProvider {
    name = 'edge-tts';

    async synthesize(text: string, audioPath: string, vttPath: string, options?: TTSOptions): Promise<void> {
        const voice = options?.voice || process.env.TTS_VOICE || 'en-US-GuyNeural';
        const rate = options?.rate || process.env.TTS_RATE || '+15%';
        const escapedText = text.replace(/"/g, '\\"');

        const command = `edge-tts --text "${escapedText}" --write-media "${audioPath}" --write-subtitles "${vttPath}" --voice ${voice} --rate=${rate}`;
        await execPromise(command);
    }
}

// ─── Coqui TTS Provider (Stub — install coqui-tts later) ─────
export class CoquiTTSProvider implements TTSProvider {
    name = 'coqui';

    async synthesize(text: string, audioPath: string, vttPath: string, options?: TTSOptions): Promise<void> {
        // Future: call Coqui TTS via Python subprocess or HTTP API
        // Example: python3 -c "from TTS.api import TTS; tts = TTS('tts_models/en/vctk/vits'); tts.tts_to_file('${text}', '${audioPath}')"
        // Note: Coqui doesn't generate VTT natively — you'd need Whisper for timestamps
        throw new Error(
            'CoquiTTSProvider not yet implemented. ' +
            'Set TTS_PROVIDER=edge-tts in .env, or implement Coqui TTS integration in this file.'
        );
    }
}

// ─── ElevenLabs Provider (Stub — paid upgrade) ───────────────
export class ElevenLabsTTSProvider implements TTSProvider {
    name = 'elevenlabs';

    async synthesize(text: string, audioPath: string, vttPath: string, options?: TTSOptions): Promise<void> {
        // Future: POST to https://api.elevenlabs.io/v1/text-to-speech/{voice_id}
        // Requires ELEVENLABS_API_KEY env var
        throw new Error(
            'ElevenLabsTTSProvider not yet implemented. ' +
            'Set TTS_PROVIDER=edge-tts in .env, or implement ElevenLabs integration in this file.'
        );
    }
}

// ─── Factory ─────────────────────────────────────────────────
export function createTTSProvider(): TTSProvider {
    const provider = process.env.TTS_PROVIDER || 'edge-tts';
    switch (provider) {
        case 'edge-tts':
            return new EdgeTTSProvider();
        case 'coqui':
            return new CoquiTTSProvider();
        case 'elevenlabs':
            return new ElevenLabsTTSProvider();
        default:
            console.warn(`[TTSProvider] Unknown provider "${provider}", falling back to Edge-TTS.`);
            return new EdgeTTSProvider();
    }
}
