import dotenv from 'dotenv';
import { createLLMProvider, LLMProvider } from '../providers/llm/llmProvider';
dotenv.config();

export interface ContentScene {
    text: string;     // What the voice says
    keyword: string;  // Keyword for Pexels background video
}

export interface ScriptOutput {
    title: string;
    hooks: ContentScene[]; // Changed from single hook to array of 3 variations
    body: ContentScene[];
    cta: ContentScene;
}

// Use the provider abstraction — swap via LLM_PROVIDER env var
let llmProvider: LLMProvider;
try {
    llmProvider = createLLMProvider();
} catch (e) {
    console.warn('[ScriptEngine] LLM provider init failed, will use mock scripts.');
}

const callLLM = async (prompt: string): Promise<string> => {
    return llmProvider.generate(prompt);
};

export const generateShortsScript = async (topic: string): Promise<ScriptOutput> => {
    // Try using the configured LLM provider
    if (llmProvider) {
        try {
            console.log(`[ScriptEngine] Starting Writer Pass for topic: ${topic}`);
            const writerPrompt = `You are an expert YouTube Shorts scriptwriter for the "Coding facts and AI news" niche. 
Generate a fast-paced, high-retention script about: ${topic}.

Rules for the Title:
- It MUST trigger curiosity or use a 'curiosity gap'.
- Avoid generic titles like "AI Is Coming For Your Job".
- Use styles like: "AI Won't Replace Developers… But This Will" or "Developers Who Ignore AI Will Disappear".

Rules for the Content:
- Focus on a strong hook (first 2 seconds), quick informative body paragraphs, and a call to action.
- Do not format as JSON yet, just write the raw text for the voiceover.`;
            
            const writerResponse = await callLLM(writerPrompt);

            console.log(`[ScriptEngine] Starting Critic Pass...`);
            const criticPrompt = `You are a Harsh Critic for YouTube Shorts scripts. Review the following script:
            
${writerResponse}

Critique the script based on the following YouTube Automation rules to maximize US-audience RPM and retention:
1. The Hook MUST be a high-curiosity psychological hook that stops the scroll. 
2. It MUST provide "click confirmation" (assuring the viewer in the first 10 seconds they clicked the right video).
3. The pacing must be fast and punchy. Eliminate any fluff.
Provide harsh, direct, actionable feedback to the writer on exactly what to change.`;

            const criticResponse = await callLLM(criticPrompt);

            console.log(`[ScriptEngine] Starting Rewriter Pass...`);
            const rewriterPrompt = `You are the Expert Scriptwriter. You wrote an initial script about ${topic}, and received the following critique from your Harsh Critic:
            
${criticResponse}

Based on this harsh feedback, REWRITE the script to be absolutely perfect for the "Coding facts and AI news" niche.

Rules for the FINAL script format:
1. **The Hook (Scene 1)**: Must be a STOPS-THE-SCROLL hook. Use shock, mystery, or a direct threat/benefit to the developer's career. Examples: "AI just changed programming forever", "Your coding job is about to change", "Stop using X right now".
2. **Confirmation**: Scene 2 must provide "Click Confirmation" — immediately prove the hook wasn't clickbait.
3. **Scene Length**: Each scene must be punchy and last only 2-3 seconds.
4. **Text Limit**: ABSOLUTELY MAX 2 lines of text per scene (approx 8-10 words). Critical for mobile readability.
5. **Pacing**: Use "Pattern Interrupt" style. Break the information into fast, logical steps.

The output must be pure JSON matching this exact structure:
{
  "title": "...",
  "hooks": [
    { "text": "...", "keyword": "..." },
    { "text": "...", "keyword": "..." },
    { "text": "...", "keyword": "..." }
  ],
  "body": [ { "text": "...", "keyword": "..." } ],
  "cta": { "text": "...", "keyword": "..." }
}
The 'keyword' should be a descriptive visual phrase for a stock video search (e.g., 'coding on laptop', 'futuristic server room', 'cyberpunk city background', 'handshake business abstract', 'artificial intelligence neon'). 
Return ONLY VALID JSON, no markdown formatting like \`\`\`json.`;

            const finalResponse = await callLLM(rewriterPrompt);
            
            // parse JSON, removing any markdown if present
            const cleanJson = finalResponse.replace(/```json/gi, '').replace(/```/g, '').trim();
            return JSON.parse(cleanJson) as ScriptOutput;
        } catch (error: any) {
            console.error("LLM Error, falling back to mock script:", error.message);
        }
    }
    
    console.log("Using mock script as no GEMINI_API_KEY was provided or an error occurred.");
    return {
        title: `Draft: ${topic}`,
        hooks: [
            { text: `Did you know that ${topic} is changing the tech world?`, keyword: "typing code" },
            { text: `Wait until you hear what's happening with ${topic}.`, keyword: "server room" },
            { text: `The secret about ${topic} is finally out.`, keyword: "cyberpunk background" }
        ],
        body: [
            { text: `Here is a fun AI fact about ${topic}.`, keyword: "frustrated developer" },
            { text: "This is a placeholder script because the Gemini API key is missing.", keyword: "artificial intelligence" },
            { text: "Adding a real API key in the .env file will generate real facts.", keyword: "computer bug" }
        ],
        cta: { text: `Subscribe for more news about ${topic}!`, keyword: "subscribe button" }
    };
};
