import Lesson from '../models/Lesson';

export const seedDatabase = async (): Promise<void> => {
  try {
    const count = await Lesson.countDocuments();
    if (count > 0) return;

    const sampleLessons = [
      {
        title: 'Binary Search: The Edge Case Every Dev Gets Wrong',
        video: '',
        notes: 'Binary search runs in O(log n) time, but most implementations have a subtle integer overflow bug. The classic mid = (left + right) / 2 can overflow on very large arrays — use mid = left + (right - left) / 2 instead. Always verify your termination condition handles the single-element case correctly.',
        quiz: JSON.stringify({
          questions: [
            'What is the time complexity of binary search?',
            'What is the integer overflow bug in the naive mid calculation?',
            'What invariant must hold for binary search to be correct?',
          ],
        }),
        difficulty: 'Intermediate',
        category: 'Algorithms',
        duration: 55,
        tags: ['algorithms', 'binary-search', 'interviews'],
        description: 'The binary search bug that trips up 80% of developers — explained in 60 seconds.',
        shortsScript: '[HOOK]\nYou have been writing binary search wrong this whole time.\n\n[PROBLEM]\nMost developers use (left + right) / 2 for mid — this overflows on large arrays.\n\n[CODE]\nconst mid = left + Math.floor((right - left) / 2);\n\n[EXPLANATION]\nThis keeps the value within safe integer bounds regardless of array size.\n\n[RESULT]\nNow your binary search is production-safe.\n\n[CTA]\nFollow for a new coding tip every day. 🚀',
      },
      {
        title: 'React Server Components: What Nobody Tells You',
        video: '',
        notes: 'React Server Components (RSC) run on the server and have zero JavaScript bundle cost on the client. They cannot use hooks, browser APIs, or event handlers. Client components must be explicitly marked with "use client" and are still hydrated on the client. The boundary between server and client should be pushed as far down the tree as possible.',
        quiz: JSON.stringify({
          questions: [
            'Can a React Server Component use useState?',
            'How do you mark a component as a client component?',
            'What is the main performance benefit of Server Components?',
          ],
        }),
        difficulty: 'Advanced',
        category: 'Web Dev',
        duration: 58,
        tags: ['react', 'nextjs', 'server-components', 'performance'],
        description: 'React Server Components in 60 seconds — the mental model that will change how you build.',
        shortsScript: '[HOOK]\nReact Server Components will break your mental model — in the best way.\n\n[PROBLEM]\nMost tutorials skip the key constraint: RSCs cannot use hooks.\n\n[CODE]\n// ✅ Server Component\nexport default async function Page() {\n  const data = await fetch("/api/data");\n  return <List data={data} />;\n}\n\n[EXPLANATION]\nThe component runs server-side — zero JS shipped to the browser.\n\n[RESULT]\nFaster load times, smaller bundle, same DX.\n\n[CTA]\nSave this — you will need it in your next Next.js project.',
      },
      {
        title: 'LLM Prompt Engineering for Developers',
        video: '',
        notes: 'Effective prompts for LLMs use four key elements: role (who the AI is), context (background information), task (what you want done), and format (how you want the output structured). Chain-of-thought prompting — asking the model to "think step by step" — dramatically improves accuracy on reasoning tasks. Always specify output format explicitly to get parseable JSON.',
        quiz: JSON.stringify({
          questions: [
            'What are the four key elements of an effective LLM prompt?',
            'What is chain-of-thought prompting?',
            'Why should you specify output format in your prompt?',
          ],
        }),
        difficulty: 'Beginner',
        category: 'AI/ML',
        duration: 60,
        tags: ['llm', 'prompt-engineering', 'ai', 'chatgpt', 'gemini'],
        description: 'The prompting technique that makes LLMs 10x more useful for developers.',
        shortsScript: '[HOOK]\nYou are using LLMs at 10% efficiency. Here is the fix.\n\n[PROBLEM]\nVague prompts get vague answers. Be surgical.\n\n[CODE]\nconst prompt = `You are a senior engineer.\nContext: ${context}\nTask: ${task}\nFormat: Return JSON with {title, notes, quiz}`;\n\n[EXPLANATION]\nRole + Context + Task + Format = consistently great output.\n\n[RESULT]\nYour LLM now returns structured, usable data every time.\n\n[CTA]\nFollow for daily AI dev tips that actually matter.',
      },
      {
        title: 'Redis Caching: Eliminate API Latency',
        video: '',
        notes: 'Redis caching reduces database load by storing frequently-accessed data in memory. The cache-aside pattern is most common: check cache first, on miss fetch from DB then write to cache with a TTL. Use setEx for automatic expiration. Cache invalidation — knowing when to clear stale data — is the hardest part and should be designed before implementation.',
        quiz: JSON.stringify({
          questions: [
            'What is the cache-aside pattern?',
            'What does setEx do differently from set in Redis?',
            'When should you invalidate a cache entry?',
          ],
        }),
        difficulty: 'Intermediate',
        category: 'Backend',
        duration: 52,
        tags: ['redis', 'caching', 'performance', 'node', 'backend'],
        description: 'How to cut your API latency by 90% with Redis caching — the right way.',
        shortsScript: '[HOOK]\nYour API is slow. Redis will fix that in 10 lines.\n\n[PROBLEM]\nEvery request hitting the DB adds 50-200ms of latency unnecessarily.\n\n[CODE]\nconst cached = await redis.get(key);\nif (cached) return JSON.parse(cached);\nconst data = await db.query(...);\nawait redis.setEx(key, 300, JSON.stringify(data));\n\n[EXPLANATION]\nCache for 5 minutes — most data does not change that fast.\n\n[RESULT]\nSub-10ms response time on cached routes.\n\n[CTA]\nLike if this saved you hours of debugging. 💡',
      },
      {
        title: 'TypeScript Generics: Stop Using "any"',
        video: '',
        notes: 'TypeScript generics allow you to write reusable functions and classes that work with any type while maintaining type safety. The syntax <T> creates a type parameter. Constraints like <T extends object> restrict what types are allowed. Conditional types (T extends U ? X : Y) enable powerful type-level programming. Using generics eliminates the need for any in most cases.',
        quiz: JSON.stringify({
          questions: [
            'What is the syntax for a generic function in TypeScript?',
            'How do you add a constraint to a generic type parameter?',
            'What is the difference between any and unknown in TypeScript?',
          ],
        }),
        difficulty: 'Intermediate',
        category: 'Web Dev',
        duration: 50,
        tags: ['typescript', 'generics', 'types', 'javascript'],
        description: 'TypeScript generics explained so clearly you will never use any again.',
      },
      {
        title: 'Neural Network Backpropagation Visualized',
        video: '',
        notes: 'Backpropagation computes the gradient of the loss function with respect to each weight using the chain rule. Forward pass: compute predictions. Backward pass: propagate error gradients from output to input layer. Each weight is updated by gradient × learning rate. Understanding the chain rule mathematically is essential for debugging training issues.',
        quiz: JSON.stringify({
          questions: [
            'What mathematical rule does backpropagation rely on?',
            'What happens during the forward pass?',
            'How is each weight updated in gradient descent?',
          ],
        }),
        difficulty: 'Advanced',
        category: 'Deep Learning',
        duration: 58,
        tags: ['neural-networks', 'backpropagation', 'deep-learning', 'ml'],
        description: 'Backpropagation in 60 seconds — the algorithm behind every trained AI model.',
      },
    ];

    await Lesson.insertMany(sampleLessons);
    console.log(`✅ Seeded database with ${sampleLessons.length} rich lessons`);
  } catch (error) {
    console.error('❌ Error seeding database:', error);
  }
};
