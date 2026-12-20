import { isObjectiveActivity } from "../../content/learning/index.js";
import type {
  Activity,
  BuildAnswerActivity,
  ContentBlock,
  LessonContent,
  WorldContent
} from "../../content/learning/index.js";

/** Hash deterministik (FNV-1a 32-bit) untuk mengacak urutan tampilan tanpa state. */
function stableHash(input: string): number {
  let hash = 2166136261;
  for (let i = 0; i < input.length; i += 1) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

/**
 * Urutan bagian build_answer diacak secara deterministik per aktivitas
 * sehingga tidak membocorkan kunci urutan, tetapi tetap konsisten saat resume.
 */
export function shuffleBuildParts(
  activity: BuildAnswerActivity
): Array<{ id: string; text: string }> {
  const sorted = [...activity.parts].sort((a, b) => {
    const diff =
      stableHash(`${activity.key}:${a.id}`) - stableHash(`${activity.key}:${b.id}`);
    return diff !== 0 ? diff : a.id.localeCompare(b.id);
  });
  const ids = sorted.map((part) => part.id);
  const alreadyCorrect =
    ids.length > 1 && ids.every((id, index) => id === activity.correctOrder[index]);
  const display = alreadyCorrect ? [...sorted.slice(1), sorted[0]!] : sorted;
  return display.map((part) => ({ id: part.id, text: part.text }));
}

function sanitizeContentBlock(block: ContentBlock): ContentBlock {
  switch (block.type) {
    case "paragraph":
    case "heading":
      return { type: block.type, text: block.text };
    case "quote":
      return {
        type: "quote",
        text: block.text,
        ...(block.source !== undefined ? { source: block.source } : {})
      };
    case "list":
      return {
        type: "list",
        ...(block.ordered !== undefined ? { ordered: block.ordered } : {}),
        items: [...block.items]
      };
    case "callout":
      return { type: "callout", tone: block.tone, title: block.title, text: block.text };
    case "table":
      return {
        type: "table",
        headers: [...block.headers],
        rows: block.rows.map((row) => [...row])
      };
  }
}

/**
 * Bentuk aktivitas yang aman dikirim SEBELUM pengguna submit.
 * Fungsi ini menyusun field secara eksplisit per tipe sehingga field kunci
 * jawaban (correctOptionId, feedback, skor, analisis, modelAnswer, dll.)
 * tidak mungkin ikut terserialisasi.
 */
export function sanitizeActivity(activity: Activity): Record<string, unknown> {
  const maxScore =
    activity.type === "independent_practice" || activity.type === "reflection"
      ? null
      : activity.maxScore;
  const base = {
    key: activity.key,
    type: activity.type,
    instruction: activity.instruction,
    ...(activity.scenario !== undefined ? { scenario: activity.scenario } : {}),
    ...(activity.question !== undefined ? { question: activity.question } : {}),
    required: activity.required,
    is_objective: isObjectiveActivity(activity.type),
    max_score: maxScore
  };

  switch (activity.type) {
    case "choose_best":
    case "spot_mistake":
    case "what_would_you_say":
    case "scenario_challenge":
      return {
        ...base,
        options: activity.options.map((option) => ({ id: option.id, text: option.text }))
      };
    case "build_answer":
      return {
        ...base,
        parts: shuffleBuildParts(activity)
      };
    case "compare_answers":
      return {
        ...base,
        criteria: [...activity.criteria],
        answers: activity.answers.map((answer) => ({ id: answer.id, text: answer.text }))
      };
    case "independent_practice":
      return {
        ...base,
        guide: [...activity.guide],
        rubric: activity.rubric.map((item) => ({
          criterion: item.criterion,
          guidance: item.guidance
        })),
        min_chars: activity.minChars
      };
    case "reflection":
      return {
        ...base,
        min_chars: activity.minChars,
        questions: activity.questions.map((question) => ({
          key: question.key,
          text: question.text
        }))
      };
  }
}

export function sanitizeLesson(lesson: LessonContent): Record<string, unknown> {
  return {
    key: lesson.key,
    world_key: lesson.worldKey,
    order: lesson.order,
    version: lesson.version,
    title: lesson.title,
    summary: lesson.summary,
    estimated_minutes: lesson.estimatedMinutes,
    objectives: [...lesson.objectives],
    materi: lesson.materi.map(sanitizeContentBlock),
    concepts: lesson.concepts.map((concept) => ({ title: concept.title, body: concept.body })),
    examples: lesson.examples.map((example) => ({
      situation: example.situation,
      answer: example.answer,
      verdict: example.verdict,
      analysis: example.analysis
    })),
    common_mistakes: lesson.commonMistakes.map((item) => ({
      mistake: item.mistake,
      impact: item.impact,
      fix: item.fix
    })),
    activities: lesson.activities.map(sanitizeActivity),
    activity_count: lesson.activities.length,
    objective_activity_count: lesson.activities.filter((activity) =>
      isObjectiveActivity(activity.type)
    ).length,
    summary_points: [...lesson.summaryPoints],
    application: {
      challenge: lesson.application.challenge,
      reflection: lesson.application.reflection
    }
  };
}

export function sanitizeWorld(world: WorldContent): Record<string, unknown> {
  return {
    key: world.key,
    order: world.order,
    title: world.title,
    subtitle: world.subtitle,
    description: world.description,
    objective: world.objective,
    estimated_minutes: world.estimatedMinutes,
    accent: world.accent,
    icon: world.icon,
    stage: world.stage
  };
}
