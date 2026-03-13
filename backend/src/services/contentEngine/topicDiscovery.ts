import axios from 'axios';

export interface TrendingTopic {
  topic: string;
  source: string;
  score: number;
  url?: string;
}

/**
 * Fetches trending developer topics from multiple sources.
 * Returns a deduplicated, scored list sorted by relevance.
 */
export const discoverTrendingTopics = async (): Promise<TrendingTopic[]> => {
  const topics: TrendingTopic[] = [];

  // Source 1: GitHub Trending (via unofficial API)
  try {
    const ghResponse = await axios.get(
      'https://api.github.com/search/repositories?q=stars:>1000+pushed:>2026-01-01&sort=stars&order=desc&per_page=10',
      { headers: { Accept: 'application/vnd.github.v3+json' }, timeout: 8000 }
    );
    const repos = ghResponse.data.items || [];
    repos.forEach((repo: any, i: number) => {
      const lang = repo.language || 'General';
      const desc = repo.description || repo.name;
      topics.push({
        topic: `${lang}: ${desc.substring(0, 60)}`,
        source: 'github',
        score: 10 - i,
        url: repo.html_url,
      });
    });
  } catch (err) {
    console.warn('[TopicDiscovery] GitHub fetch failed:', (err as Error).message);
  }

  // Source 2: Dev.to trending articles
  try {
    const devtoResponse = await axios.get(
      'https://dev.to/api/articles?top=7&per_page=10',
      { timeout: 8000 }
    );
    const articles = devtoResponse.data || [];
    articles.forEach((article: any, i: number) => {
      topics.push({
        topic: article.title,
        source: 'devto',
        score: 8 - i,
        url: article.url,
      });
    });
  } catch (err) {
    console.warn('[TopicDiscovery] Dev.to fetch failed:', (err as Error).message);
  }

  // Fallback static topics (always available)
  const STATIC_TOPICS: TrendingTopic[] = [
    { topic: 'React Server Components deep dive', source: 'static', score: 7 },
    { topic: 'Binary search edge cases every dev gets wrong', source: 'static', score: 7 },
    { topic: 'FastAPI vs Express: which is faster?', source: 'static', score: 6 },
    { topic: 'Redis caching patterns for Node.js', source: 'static', score: 6 },
    { topic: 'TypeScript generics explained visually', source: 'static', score: 5 },
    { topic: 'Async/await pitfalls in JavaScript', source: 'static', score: 5 },
    { topic: 'LLM prompt engineering for developers', source: 'static', score: 8 },
    { topic: 'Docker zero to deploy in 60 seconds', source: 'static', score: 6 },
    { topic: 'Next.js App Router vs Pages Router', source: 'static', score: 7 },
    { topic: 'Python list comprehension vs for loops performance', source: 'static', score: 5 },
  ];

  topics.push(...STATIC_TOPICS);

  // Deduplicate and sort by score
  const seen = new Set<string>();
  return topics
    .filter(t => {
      const key = t.topic.toLowerCase().substring(0, 40);
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    })
    .sort((a, b) => b.score - a.score);
};
