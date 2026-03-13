/**
 * LLM Provider Abstraction
 * 
 * Supports swapping between Gemini (default), local LLM (future), 
 * OpenAI (future), etc. via LLM_PROVIDER env variable.
 */
import axios from 'axios';
import dotenv from 'dotenv';
dotenv.config();

export interface LLMProvider {
    name: string;
    generate(prompt: string): Promise<string>;
}

// ─── Gemini Provider (Default) ───────────────────────────────
export class GeminiProvider implements LLMProvider {
    name = 'gemini';
    private apiKey: string;
    private apiUrl: string;

    constructor() {
        this.apiKey = process.env.GEMINI_API_KEY || '';
        this.apiUrl = 'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent';
    }

    async generate(prompt: string): Promise<string> {
        if (!this.apiKey || this.apiKey === 'mock') {
            throw new Error('GEMINI_API_KEY not configured');
        }
        const response = await axios.post(`${this.apiUrl}?key=${this.apiKey}`, {
            contents: [{ parts: [{ text: prompt }] }]
        });
        return response.data.candidates[0].content.parts[0].text;
    }
}

// ─── Local LLM Provider (Stub — swap in gpt4all/llama.cpp later) ─
export class LocalLLMProvider implements LLMProvider {
    name = 'local';

    async generate(prompt: string): Promise<string> {
        // Future: integrate gpt4all or llama.cpp here
        // const { GPT4All } = require('gpt4all');
        // const model = new GPT4All('ggml-gpt4all-j.bin');
        // return await model.prompt(prompt);
        throw new Error(
            'LocalLLMProvider not yet implemented. ' +
            'Set LLM_PROVIDER=gemini in .env, or implement gpt4all/llama.cpp integration in this file.'
        );
    }
}

// ─── Factory ─────────────────────────────────────────────────
export function createLLMProvider(): LLMProvider {
    const provider = process.env.LLM_PROVIDER || 'gemini';
    switch (provider) {
        case 'gemini':
            return new GeminiProvider();
        case 'local':
            return new LocalLLMProvider();
        default:
            console.warn(`[LLMProvider] Unknown provider "${provider}", falling back to Gemini.`);
            return new GeminiProvider();
    }
}
