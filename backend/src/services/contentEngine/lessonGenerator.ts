import axios from 'axios';

export interface GeneratedLesson {
  title: string;
  notes: string;
  code: string;
  quiz: { questions: string[] };
  tags: string[];
  description: string;
  difficulty: 'Beginner' | 'Intermediate' | 'Advanced';
  category: string;
  duration: number;
}

const GEMINI_API_URL = 'https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent';

/**
 * Calls the Gemini API to generate a full lesson from a topic string.
 * Falls back to a structured mock if the API key is not configured.
 */
export const generateLessonFromTopic = async (topic: string): Promise<GeneratedLesson> => {
  const apiKey = process.env.GEMINI_API_KEY;

  if (apiKey) {
    return generateWithGemini(topic, apiKey);
  }

  console.warn('[LessonGenerator] No GEMINI_API_KEY set — using mock generator');
  return generateMockLesson(topic);
};

const generateWithGemini = async (topic: string, apiKey: string): Promise<GeneratedLesson> => {
  const prompt = `You are an expert programming educator creating a concise lesson for a developer education platform.

Generate a lesson about: "${topic}"

Respond ONLY with valid JSON in this exact format:
{
  "title": "Concise lesson title (max 60 chars)",
  "difficulty": "Beginner" | "Intermediate" | "Advanced",
  "category": "AI/ML" | "Algorithms" | "Web Dev" | "NLP" | "Computer Vision" | "Deep Learning" | "Backend" | "Data Structures",
  "duration": 60,
  "notes": "3-4 sentences explaining the concept clearly, covering edge cases and why it matters",
  "code": "A short, illustrative code snippet (15-25 lines max, use Python or JavaScript)",
  "quiz": {
    "questions": [
      "What is the time complexity of this approach?",
      "When would you use this over the alternative?",
      "What is a common mistake developers make with this?"
    ]
  },
  "tags": ["tag1", "tag2", "tag3"],
  "description": "One-sentence YouTube description (max 120 chars)"
}`;

  try {
    const response = await axios.post(
      `${GEMINI_API_URL}?key=${apiKey}`,
      {
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: { temperature: 0.7, maxOutputTokens: 1024 },
      },
      { timeout: 30000 }
    );

    const raw = response.data.candidates?.[0]?.content?.parts?.[0]?.text || '';
    const jsonMatch = raw.match(/\{[\s\S]*\}/);
    if (!jsonMatch) throw new Error('No JSON found in Gemini response');
    return JSON.parse(jsonMatch[0]) as GeneratedLesson;
  } catch (err: any) {
    console.error('[LessonGenerator] Gemini API error:', err.message);
    return generateMockLesson(topic);
  }
};

/**
 * Mock generator used as fallback when no API key is present.
 * Generates plausible lesson content deterministically from the topic string.
 */
const generateMockLesson = (topic: string): GeneratedLesson => {
  const words = topic.split(' ');
  const isAlgorithm = /search|sort|tree|graph|array|hash|binary|dynamic/i.test(topic);
  const isML = /ai|ml|neural|deep|learning|model|nlp|llm/i.test(topic);
  const isWeb = /react|vue|next|api|rest|http|node|express|fastapi/i.test(topic);

  const category = isML ? 'AI/ML' : isAlgorithm ? 'Algorithms' : isWeb ? 'Web Dev' : 'Backend';
  const difficulty = topic.toLowerCase().includes('advanced') ? 'Advanced'
    : topic.toLowerCase().includes('basic') || topic.toLowerCase().includes('intro') ? 'Beginner'
    : 'Intermediate';

  const codeExamples: Record<string, string> = {
    'AI/ML': `# Example: Simple linear regression\nimport numpy as np\n\nX = np.array([1, 2, 3, 4, 5])\ny = np.array([2, 4, 5, 4, 5])\n\n# Calculate slope and intercept\nslope = np.cov(X, y)[0, 1] / np.var(X)\nintercept = np.mean(y) - slope * np.mean(X)\n\nprint(f"y = {slope:.2f}x + {intercept:.2f}")`,
    'Algorithms': `function binarySearch(arr, target) {\n  let left = 0;\n  let right = arr.length - 1; // BUG: many use arr.length\n  \n  while (left <= right) {\n    const mid = left + Math.floor((right - left) / 2);\n    if (arr[mid] === target) return mid;\n    if (arr[mid] < target) left = mid + 1;\n    else right = mid - 1;\n  }\n  return -1;\n}`,
    'Web Dev': `// React: avoid unnecessary re-renders\nimport { memo, useCallback } from 'react';\n\nconst ExpensiveChild = memo(({ onAction }) => {\n  console.log('rendered');\n  return <button onClick={onAction}>Click</button>;\n});\n\nfunction Parent() {\n  const handleAction = useCallback(() => {\n    // stable reference across renders\n  }, []);\n  return <ExpensiveChild onAction={handleAction} />;\n}`,
    'Backend': `// Redis caching middleware\nconst cache = async (req, res, next) => {\n  const key = req.originalUrl;\n  const cached = await redis.get(key);\n  \n  if (cached) {\n    return res.json(JSON.parse(cached));\n  }\n  \n  res.sendResponse = res.json;\n  res.json = (body) => {\n    redis.setEx(key, 300, JSON.stringify(body));\n    res.sendResponse(body);\n  };\n  next();\n};`,
  };

  return {
    title: topic.substring(0, 60),
    difficulty,
    category,
    duration: 60,
    notes: `${topic} is a critical concept in modern ${category} development. Understanding it helps you write more performant and maintainable code. Most developers encounter subtle bugs in this area because they skip edge cases. This lesson covers the key patterns you need to know.`,
    code: codeExamples[category] || codeExamples['Backend'],
    quiz: {
      questions: [
        `What is the main advantage of understanding ${words[0] || topic}?`,
        `What common mistake do developers make with ${topic}?`,
        `How would you test your implementation of ${topic}?`,
      ],
    },
    tags: [category.toLowerCase(), difficulty.toLowerCase(), ...words.slice(0, 3)],
    description: `Learn ${topic} in 60 seconds — the tip that every developer needs.`,
  };
};
