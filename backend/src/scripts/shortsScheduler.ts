import cron from 'node-cron';
import { processAutomatedShort } from '../workers/shortsWorker';
import dotenv from 'dotenv';

dotenv.config();

// Define our target topics for the "Coding & AI" niche
const topics = [
    "Mind-blowing facts about Python",
    "How the first computer bug was actually a real moth",
    "Why AI will not replace junior developers just yet",
    "The secret history of JavaScript",
    "The most powerful AI models in 2026",
    "Why you should learn C++ in 2026",
    "How neural networks actually learn",
    "The truth about quantum computing for devs"
];

const getRandomTopic = () => topics[Math.floor(Math.random() * topics.length)];

// Schedule the cron job to run 3 times a day for "income based growth"
// Example: 9:00 AM, 3:00 PM, and 9:00 PM
// Cron syntax: 'minute hour day-of-month month day-of-week'

console.log('🚀 Automated Shorts Scheduler started!');
console.log('Scheduled to run at 9 AM, 3 PM, and 9 PM daily.');

cron.schedule('0 9,15,21 * * *', async () => {
    const topic = getRandomTopic();
    console.log(`[Scheduler] ${new Date().toISOString()} Starting scheduled job for topic: ${topic}`);
    try {
        await processAutomatedShort(topic);
    } catch (err) {
        console.error('[Scheduler] Job failed:', err);
    }
});

// Immediately run one job for testing if requested via CLI flag
if (process.argv.includes('--run-now')) {
    const topic = getRandomTopic();
    console.log(`[Scheduler] Running immediate job for topic: ${topic}`);
    processAutomatedShort(topic).catch(err => console.error('[Scheduler] Immediate job failed:', err));
}
