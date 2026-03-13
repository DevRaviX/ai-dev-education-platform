/**
 * Script Builder
 *
 * Builds high-retention YouTube Shorts scripts following the proven structure:
 *
 *   0–2s   HOOK      — Provocative statement that stops the scroll
 *   2–8s   PROBLEM   — Pain point developers face
 *   8–30s  CODE/DEMO — The actual content
 *  30–45s  EXPLANATION — Why it works
 *  45–55s  RESULT    — The payoff
 *  55–60s  CTA       — Follow / like / comment
 */

export interface ShortsScript {
  hook: string;
  problem: string;
  code: string;
  explanation: string;
  result: string;
  cta: string;
  fullScript: string;
  estimatedDurationSeconds: number;
}

export interface ScriptInput {
  topic: string;
  title: string;
  code: string;
  notes: string;
  difficulty: string;
  category: string;
}

const CTA_VARIANTS = [
  'Follow for a new coding tip every day. 🚀',
  'Like if this saved you hours of debugging. 💡',
  'Save this — you WILL need it later.',
  'Comment the language you want next. 👇',
  'Follow for daily dev tips that actually matter.',
];

export const buildShortsScript = (input: ScriptInput): ShortsScript => {
  const { topic, title, code, notes, difficulty, category } = input;

  // Hook — provocative, scroll-stopping (2s ≈ 25 words)
  const hookTemplates = [
    `You are probably ${topic.toLowerCase()} wrong — and it's costing you performance.`,
    `Most ${difficulty.toLowerCase()} developers get ${title} completely backwards.`,
    `This ${category} mistake is so common it's practically a meme.`,
    `Stop writing ${title} like this. Here's the right way.`,
    `${title} in 45 seconds — the part your tutorial skipped.`,
  ];
  const hook = hookTemplates[Math.floor(Math.random() * hookTemplates.length)];

  // Problem (8s ≈ 80 words)
  const firstSentence = notes.split('.')[0] || `Understanding ${topic} is critical for production code.`;
  const problem = `Here's what most tutorials miss: ${firstSentence}. This causes subtle bugs that are nearly impossible to trace later.`;

  // Code snippet — take first 300 chars for a Short
  const codeSnippet = code.substring(0, 300).trim();

  // Explanation (derived from notes)
  const noteSentences = notes.split('.').slice(0, 3).join('. ').trim();
  const explanation = noteSentences || `This pattern works because it handles edge cases that the naive approach misses.`;

  // Result
  const result = `Now you have a ${difficulty.toLowerCase()}-level understanding of ${title} that will make your code faster, cleaner, and bug-free.`;

  // CTA
  const cta = CTA_VARIANTS[Math.floor(Math.random() * CTA_VARIANTS.length)];

  const fullScript = [
    `[HOOK — 0-2s]\n${hook}`,
    `[PROBLEM — 2-8s]\n${problem}`,
    `[CODE — 8-30s]\n${codeSnippet}`,
    `[EXPLANATION — 30-45s]\n${explanation}`,
    `[RESULT — 45-55s]\n${result}`,
    `[CTA — 55-60s]\n${cta}`,
  ].join('\n\n');

  const wordsPerSecond = 2.5;
  const wordCount = fullScript.split(/\s+/).length;
  const estimatedDurationSeconds = Math.min(60, Math.round(wordCount / wordsPerSecond));

  return { hook, problem, code: codeSnippet, explanation, result, cta, fullScript, estimatedDurationSeconds };
};
