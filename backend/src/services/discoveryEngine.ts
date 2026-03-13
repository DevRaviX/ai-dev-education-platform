/**
 * Discovery Engine
 * Fetches trending topics from Google Trends to feed the content pipeline.
 */
// @ts-ignore
import googleTrends from 'google-trends-api';

export const getTrendingTopics = async (category_code: string = 't'): Promise<string[]> => {
    try {
        console.log('[DiscoveryEngine] Fetching real-time trends for category:', category_code);
        // 't' stands for Sci/Tech category in Google Trends
        const results = await googleTrends.realTimeTrends({
            geo: 'US',
            category: category_code,
        });
        
        const parsed = JSON.parse(results);
        const storySummaries = parsed?.storySummaries?.trendingStories || [];
        
        if (storySummaries.length > 0) {
            // Extract the main title of each trending story
            const topics = storySummaries.map((story: any) => story.title);
            console.log(`[DiscoveryEngine] Found ${topics.length} trending topics.`);
            return topics;
        }
        
    } catch (error) {
        console.error('[DiscoveryEngine] Error fetching Google Trends:', error);
    }
    
    // Fallback topics if API fails or returns nothing
    console.log('[DiscoveryEngine] Using fallback topics.');
    return [
        "AI replacing programmers",
        "New JavaScript framework",
        "ChatGPT latest update",
        "Future of software engineering",
        "Tech layoffs and AI",
        "Python vs Rust for AI"
    ];
};
