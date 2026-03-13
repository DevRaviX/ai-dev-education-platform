import cron from 'node-cron';
import { videoQueue } from '../workers/videoQueue';

/**
 * FactoryScheduler
 * Responsbile for automating the 'Viral Factory' output.
 * Target: 10 videos per day.
 * Interval: Every 2 hours and 24 minutes (10 times/24h).
 */
export const initFactoryScheduler = () => {
    console.log('🏗️  Viral Factory Scheduler Initialized [Target: 10 videos/day]');

    // Schedule: Every 144 minutes (2.4 hours)
    // Formula: (24 * 60) / 10 = 144
    // Using a more readable 'every 2 hours and 24 minutes' approach
    // '0 */144 * * * *' is tricky with standard cron, so we'll use a 2-hour interval 
    // or a specific list of times for maximum control.
    
    const productionTimes = [
        '0 0', '24 2', '48 4', '12 7', '36 9', 
        '0 12', '24 14', '48 16', '12 19', '36 21'
    ];

    productionTimes.forEach((time, index) => {
        const [minute, hour] = time.split(' ');
        const cronExpression = `${minute} ${hour} * * *`;

        cron.schedule(cronExpression, async () => {
            console.log(`[Factory] 🎬 Production Window ${index + 1}/10 opened. Launching Auto-Pilot...`);
            
            try {
                const job = await videoQueue.add('render-short', {
                    topic: '', // Auto-discovery enabled
                    script: null,
                    options: {
                        autoDiscover: true,
                        style: 'premium',
                        abTest: true // Always A/B test for the factory output
                    }
                });
                console.log(`[Factory] ✅ Job ${job.id} queued successfully.`);
            } catch (err: any) {
                console.error(`[Factory] ❌ Failed to queue automated job:`, err.message);
            }
        });
    });

    console.log(`[Factory] 📅 10 production slots scheduled for the next 24 hours.`);
};
