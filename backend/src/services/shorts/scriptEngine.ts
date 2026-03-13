import axios from 'axios';
import dotenv from 'dotenv';
dotenv.config();

export interface ContentScene {
    text: string;     // What the voice says
    keyword: string;  // Keyword for Pexels background video
}

export interface ScriptOutput {
    title: string;
    hook: ContentScene;
    body: ContentScene[];
    cta: ContentScene;
}

const GEMINI_API_URL = 'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent';

const callGemini = async (prompt: string, apiKey: string): Promise<string> => {
    const response = await axios.post(`${GEMINI_API_URL}?key=${apiKey}`, {
        contents: [{ parts: [{ text: prompt }] }]
    });
    return response.data.candidates[0].content.parts[0].text;
};

export const generateShortsScript = async (topic: string): Promise<ScriptOutput> => {
    const apiKey = process.env.GEMINI_API_KEY;
    
    // Niche is predefined as "Coding facts and AI news" based on user selection
    
    if (apiKey && apiKey !== 'mock' && apiKey.trim() !== '') {
        try {
            console.log(`[ScriptEngine] Starting Writer Pass for topic: ${topic}`);
            const writerPrompt = `You are an expert YouTube Shorts scriptwriter for the "Coding facts and AI news" niche. 
Generate a fast-paced script about: ${topic}.
Focus on a strong hook, quick informative body paragraphs, and a call to action.
Do not format as JSON yet, just write the raw text for the voiceover.`;
            
            const writerResponse = await callGemini(writerPrompt, apiKey);

            console.log(`[ScriptEngine] Starting Critic Pass...`);
            const criticPrompt = `You are a Harsh Critic for YouTube Shorts scripts. Review the following script:
            
${writerResponse}

Critique the script based on the following YouTube Automation rules to maximize US-audience RPM and retention:
1. The Hook MUST be a high-curiosity psychological hook that stops the scroll. 
2. It MUST provide "click confirmation" (assuring the viewer in the first 10 seconds they clicked the right video).
3. The pacing must be fast and punchy. Eliminate any fluff.
Provide harsh, direct, actionable feedback to the writer on exactly what to change.`;

            const criticResponse = await callGemini(criticPrompt, apiKey);

            console.log(`[ScriptEngine] Starting Rewriter Pass...`);
            const rewriterPrompt = `You are the Expert Scriptwriter. You wrote an initial script about ${topic}, and received the following critique from your Harsh Critic:
            
${criticResponse}

Based on this harsh feedback, REWRITE the script to be absolutely perfect for the "Coding facts and AI news" niche.

Rules for the FINAL script format:
1. **The Hook (Scene 1)**: Must stop the scroll and provide "click confirmation".
2. **Scene Length**: Each scene must be punchy and last only 2-3 seconds.
3. **Text Limit**: ABSOLUTELY MAX 2 lines of text per scene (approx 8-10 words). This is critical for mobile readability.
4. **Pacing**: Use "Pattern Interrupt" style. Break the information into fast, logical steps.

The output must be pure JSON matching this exact structure:
{
  "title": "...",
  "hook": { "text": "...", "keyword": "..." },
  "body": [ { "text": "...", "keyword": "..." } ],
  "cta": { "text": "...", "keyword": "..." }
}
The 'keyword' should be a single compelling visual keyword for a stock video search (e.g., 'matrix', 'robot', 'hacker', 'code', 'server'). 
Return ONLY VALID JSON, no markdown formatting like \`\`\`json.`;

            const finalResponse = await callGemini(rewriterPrompt, apiKey);
            
            // parse JSON, removing any markdown if present
            const cleanJson = finalResponse.replace(/```json/gi, '').replace(/```/g, '').trim();
            return JSON.parse(cleanJson) as ScriptOutput;
        } catch (error: any) {
            console.error("Gemini API Error, falling back to mock script:", error?.response?.data || error.message);
        }
    }
    
    console.log("Using mock script as no GEMINI_API_KEY was provided or an error occurred.");
    return {
        title: `Draft: ${topic}`,
        hook: { text: `Did you know that ${topic} is changing the tech world?`, keyword: "typing code" },
        body: [
            { text: `Here is a fun AI fact about ${topic}.`, keyword: "frustrated developer" },
            { text: "This is a placeholder script because the Gemini API key is missing.", keyword: "artificial intelligence" },
            { text: "Adding a real API key in the .env file will generate real facts.", keyword: "computer bug" }
        ],
        cta: { text: `Subscribe for more news about ${topic}!`, keyword: "subscribe button" }
    };
};
