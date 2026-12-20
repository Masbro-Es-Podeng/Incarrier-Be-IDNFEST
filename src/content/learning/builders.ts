import type {
  Activity,
  BuildAnswerActivity,
  ChooseBestActivity,
  CommonMistake,
  CompareAnswersActivity,
  Concept,
  ContentBlock,
  IndependentPracticeActivity,
  LessonContent,
  ReflectionActivity,
  ScenarioChallengeActivity,
  SpotMistakeActivity,
  WhatWouldYouSayActivity,
  WorkedExample
} from "./types.js";

/* ---------------- blok materi ---------------- */

export const p = (text: string): ContentBlock => ({ type: "paragraph", text });
export const h = (text: string): ContentBlock => ({ type: "heading", text });
export const ul = (...items: string[]): ContentBlock => ({ type: "list", items });
export const ol = (...items: string[]): ContentBlock => ({ type: "list", ordered: true, items });
export const note = (title: string, text: string, tone: "info" | "tip" | "warning" = "info"): ContentBlock => ({
  type: "callout",
  tone,
  title,
  text
});
export const tbl = (headers: string[], rows: string[][]): ContentBlock => ({ type: "table", headers, rows });
export const q = (text: string, source?: string): ContentBlock => ({ type: "quote", text, source });

/* ---------------- aktivitas ---------------- */

type CommonInput = {
  key: string;
  instruction: string;
  scenario?: string;
  question?: string;
};

export function chooseBest(input: CommonInput & {
  options: [id: string, text: string, feedback: string][];
  correct: string;
}): ChooseBestActivity {
  return {
    type: "choose_best",
    key: input.key,
    instruction: input.instruction,
    ...(input.scenario ? { scenario: input.scenario } : {}),
    ...(input.question ? { question: input.question } : {}),
    required: true,
    maxScore: 100,
    options: input.options.map(([id, text, feedback]) => ({ id, text, feedback })),
    correctOptionId: input.correct
  };
}

export function spotMistake(input: CommonInput & {
  options: [id: string, text: string, feedback: string][];
  correct: string[];
}): SpotMistakeActivity {
  return {
    type: "spot_mistake",
    key: input.key,
    instruction: input.instruction,
    ...(input.scenario ? { scenario: input.scenario } : {}),
    ...(input.question ? { question: input.question } : {}),
    required: true,
    maxScore: 100,
    options: input.options.map(([id, text, feedback]) => ({ id, text, feedback })),
    correctOptionIds: input.correct
  };
}

export function buildAnswer(input: CommonInput & {
  parts: [id: string, text: string][];
  order: string[];
  explanation: string;
}): BuildAnswerActivity {
  return {
    type: "build_answer",
    key: input.key,
    instruction: input.instruction,
    ...(input.scenario ? { scenario: input.scenario } : {}),
    ...(input.question ? { question: input.question } : {}),
    required: true,
    maxScore: 100,
    parts: input.parts.map(([id, text]) => ({ id, text })),
    correctOrder: input.order,
    explanation: input.explanation
  };
}

export function compareAnswers(input: CommonInput & {
  answers: [id: string, text: string, analysis: string][];
  better: string;
  criteria: string[];
  explanation: string;
}): CompareAnswersActivity {
  return {
    type: "compare_answers",
    key: input.key,
    instruction: input.instruction,
    ...(input.scenario ? { scenario: input.scenario } : {}),
    ...(input.question ? { question: input.question } : {}),
    required: true,
    maxScore: 100,
    answers: input.answers.map(([id, text, analysis]) => ({ id, text, analysis })),
    betterOptionId: input.better,
    criteria: input.criteria,
    explanation: input.explanation
  };
}

type ScoredInput = CommonInput & {
  /** [id, teks jawaban, umpan balik utama, skor 0..100, konsekuensi, penjelasan tambahan?] */
  options: [id: string, text: string, feedback: string, score: number, consequence: string, detail?: string][];
  explanation: string;
};

function scoredOptions(options: ScoredInput["options"]) {
  return options.map(([id, text, feedback, score, consequence, detail]) => ({
    id,
    text,
    score,
    consequence,
    feedback: detail ? `${feedback} ${detail}` : feedback
  }));
}

export function whatWouldYouSay(input: ScoredInput): WhatWouldYouSayActivity {
  return {
    type: "what_would_you_say",
    key: input.key,
    instruction: input.instruction,
    ...(input.scenario ? { scenario: input.scenario } : {}),
    ...(input.question ? { question: input.question } : {}),
    required: true,
    maxScore: 100,
    options: scoredOptions(input.options),
    explanation: input.explanation
  };
}

export function scenarioChallenge(input: ScoredInput): ScenarioChallengeActivity {
  return {
    type: "scenario_challenge",
    key: input.key,
    instruction: input.instruction,
    ...(input.scenario ? { scenario: input.scenario } : {}),
    ...(input.question ? { question: input.question } : {}),
    required: true,
    maxScore: 100,
    options: scoredOptions(input.options),
    explanation: input.explanation
  };
}

export function independentPractice(input: CommonInput & {
  guide: string[];
  rubric: [criterion: string, guidance: string][];
  modelAnswer: string;
  minChars?: number;
}): IndependentPracticeActivity {
  return {
    type: "independent_practice",
    key: input.key,
    instruction: input.instruction,
    ...(input.scenario ? { scenario: input.scenario } : {}),
    ...(input.question ? { question: input.question } : {}),
    required: true,
    guide: input.guide,
    rubric: input.rubric.map(([criterion, guidance]) => ({ criterion, guidance })),
    minChars: input.minChars ?? 80,
    modelAnswer: input.modelAnswer
  };
}

export function reflection(input: CommonInput & {
  questions: [key: string, text: string][];
  minChars?: number;
}): ReflectionActivity {
  return {
    type: "reflection",
    key: input.key,
    instruction: input.instruction,
    ...(input.scenario ? { scenario: input.scenario } : {}),
    required: true,
    questions: input.questions.map(([key, text]) => ({ key, text })),
    minChars: input.minChars ?? 40
  };
}

/* ---------------- lesson ---------------- */

export type LessonSeed = Omit<LessonContent, "activities" | "key" | "worldKey" | "order" | "version"> & {
  activities: Activity[];
  concepts: Concept[];
  examples: WorkedExample[];
  commonMistakes: CommonMistake[];
};

/** Menyusun lesson berurutan di dalam satu dunia (murni, tanpa state modul). */
export function worldLessons(worldKey: string, seeds: LessonSeed[]): LessonContent[] {
  return seeds.map((seed, index) => ({
    ...seed,
    key: `${worldKey}-l${String(index + 1).padStart(2, "0")}`,
    worldKey,
    order: index + 1,
    version: 1
  }));
}
