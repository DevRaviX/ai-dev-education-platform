import axios from 'axios';
import dotenv from 'dotenv';
dotenv.config();

export interface LongContentScene {
    text: string;
    keyword: string;
}

export interface LongScriptOutput {
    title: string;
    hook: LongContentScene;
    intro: LongContentScene;
    chapters: {
        title: string;
        scenes: LongContentScene[];
    }[];
    outro: LongContentScene;
}

const GEMINI_API_URL = 'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent';

const callGemini = async (prompt: string, apiKey: string): Promise<string> => {
    const response = await axios.post(`${GEMINI_API_URL}?key=${apiKey}`, {
        contents: [{ parts: [{ text: prompt }] }]
    });
    return response.data.candidates[0].content.parts[0].text;
};

export const generateLongFormScript = async (topic: string): Promise<LongScriptOutput> => {
    const apiKey = process.env.GEMINI_API_KEY;
    
    if (apiKey && apiKey !== 'mock' && apiKey.trim() !== '') {
        try {
            console.log(`[LongFormEngine] Generating script for topic: ${topic}`);
            const prompt = `You are an expert YouTube scriptwriter for long-form "Browseable" videos in the "Coding facts and AI news" niche.
Generate a comprehensive script about: ${topic}.
The video should be structured with a strong hook that proves "click confirmation", an intro, multiple detailed chapters, and a strong outro.
Focus on storytelling, keeping the viewer engaged, and using US-centric slang and phrases where appropriate to maximize audience retention.

The output must be pure JSON matching this exact structure:
{
  "title": "...",
  "hook": { "text": "...", "keyword": "..." },
  "intro": { "text": "...", "keyword": "..." },
  "chapters": [
    {
      "title": "...",
      "scenes": [
        { "text": "...", "keyword": "..." }
      ]
    }
  ],
  "outro": { "text": "...", "keyword": "..." }
}
The 'keyword' should be a single compelling visual keyword for a stock video search.
Return ONLY VALID JSON, no markdown formatting.`;
            
            const response = await callGemini(prompt, apiKey);
            const cleanJson = response.replace(/```json/gi, '').replace(/```/g, '').trim();
            return JSON.parse(cleanJson) as LongScriptOutput;
        } catch (error: any) {
            console.error("Gemini API Error, falling back to mock script:", error?.response?.data || error.message);
        }
    }
    
    console.log("Using mock script as no GEMINI_API_KEY was provided or an error occurred.");
    return {
        title: `Draft Long-Form: ${topic}`,
        hook: { text: `Have you ever wondered about ${topic}?`, keyword: "mystery" },
        intro: { text: `Today we dive deep into the fascinating world of ${topic}.`, keyword: "deep dive" },
        chapters: [
            {
                title: "Chapter 1: The Beginning",
                scenes: [
                    { text: `It all started when developers needed a solution for ${topic}.`, keyword: "code history" }
                ]
            }
        ],
        outro: { text: `Thanks for watching our deep dive on ${topic}!`, keyword: "subscribe" }
    };
};
