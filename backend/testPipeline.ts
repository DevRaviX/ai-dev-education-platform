import { generateShortsScript } from './src/services/shorts/scriptEngine';
import { generateAudioFiles } from './src/services/shorts/audioEngine';
import { generateVisuals } from './src/services/shorts/visualEngine';
import { renderShort } from './src/services/shorts/renderEngine';
import path from 'path';
import fs from 'fs';

const testPipeline = async () => {
    try {
        console.log('--- STARTING AI SHORTS PIPELINE ---');
        const workDir = path.join(__dirname, 'temp_shorts_render');
        if (!fs.existsSync(workDir)) fs.mkdirSync(workDir, { recursive: true });

        // Step 1: Script
        console.log('1. Generating Script...');
        const script = await generateShortsScript('Why JavaScript is weird but awesome');
        console.log('Script Output:', JSON.stringify(script, null, 2));

        // Step 2: Audio & Subtitles
        console.log('2. Generating Audio & Subtitles...');
        const audioResults = await generateAudioFiles(script, workDir);

        // Step 3: Backgrounds
        console.log('3. Generating Visuals (Backgrounds)...');
        const keywords = audioResults.map(a => a.keyword);
        const visualResults = await generateVisuals(keywords, workDir);

        // Step 4: Render
        console.log('4. Rendering Final Short...');
        const finalOutput = await renderShort(audioResults.length, workDir, 'final_youtube_short.mp4');
        
        console.log(`\n🎉 Pipeline Finished Successfully! Video saved to: ${finalOutput.finalVideoPath}`);
    } catch (e) {
        console.error('Pipeline failed:', e);
    }
};

testPipeline();
