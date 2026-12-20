import { describe, expect, it } from "vitest";
import {
  ACTIVITY_TYPES,
  CONTENT_VERSION,
  LEARNING_LESSONS,
  WORLDS,
  computeUnlockedLessonKeys,
  getFirstIncompleteLessonKey,
  getNextLessonKey,
  isObjectiveActivity,
  validateLearningContent
} from "../src/content/learning/index.js";
import type { Activity } from "../src/content/learning/index.js";
import { validateAndGradeResponse } from "../src/modules/learning/grading.js";
import { sanitizeActivity, sanitizeLesson } from "../src/modules/learning/sanitize.js";

function collectKeys(value: unknown, keys = new Set<string>()): Set<string> {
  if (Array.isArray(value)) {
    for (const item of value) collectKeys(item, keys);
  } else if (typeof value === "object" && value !== null) {
    for (const [key, nested] of Object.entries(value)) {
      keys.add(key);
      collectKeys(nested, keys);
    }
  }
  return keys;
}

function collectStrings(value: unknown, strings = new Set<string>()): Set<string> {
  if (typeof value === "string") {
    strings.add(value);
  } else if (Array.isArray(value)) {
    for (const item of value) collectStrings(item, strings);
  } else if (typeof value === "object" && value !== null) {
    for (const nested of Object.values(value)) collectStrings(nested, strings);
  }
  return strings;
}

function correctResponseFor(activity: Activity): Record<string, unknown> {
  switch (activity.type) {
    case "choose_best":
      return { option_id: activity.correctOptionId };
    case "spot_mistake":
      return { option_ids: [...activity.correctOptionIds] };
    case "build_answer":
      return { order: [...activity.correctOrder] };
    case "compare_answers":
      return { option_id: activity.betterOptionId };
    case "what_would_you_say":
    case "scenario_challenge": {
      const best = [...activity.options].sort((a, b) => b.score - a.score)[0];
      return { option_id: best?.id };
    }
    case "independent_practice":
      return { text: "x".repeat(activity.minChars) };
    case "reflection": {
      const answers: Record<string, string> = {};
      for (const question of activity.questions) {
        answers[question.key] = "y".repeat(activity.minChars);
      }
      return { answers };
    }
  }
}

describe("Learning content package", () => {
  it("passes validation with the expected world, lesson, and activity targets", () => {
    const report = validateLearningContent();
    expect(report.errors).toEqual([]);
    expect(report.ok).toBe(true);
    expect(CONTENT_VERSION).toMatch(/^\d+\.\d+\.\d+$/);

    expect(WORLDS.map((world) => world.title)).toEqual([
      "Interview Basics",
      "First Impression",
      "Master the Questions",
      "Build Your Story",
      "Behavioral Arena",
      "Think on Your Feet",
      "Speak with Confidence",
      "Tough Questions",
      "Interview Closing",
      "The Interview Arena"
    ]);
    expect(LEARNING_LESSONS.length).toBe(45);

    const activities = LEARNING_LESSONS.flatMap((lesson) => lesson.activities);
    expect(activities.length).toBeGreaterThanOrEqual(135);

    const typeCounts = new Map<string, number>();
    for (const activity of activities) {
      typeCounts.set(activity.type, (typeCounts.get(activity.type) ?? 0) + 1);
    }
    for (const type of ACTIVITY_TYPES) {
      expect(typeCounts.get(type) ?? 0).toBeGreaterThan(0);
    }

    const objective = activities.filter((activity) => isObjectiveActivity(activity.type));
    const subjective = activities.filter((activity) => !isObjectiveActivity(activity.type));
    expect(objective.length).toBeGreaterThanOrEqual(60);
    expect(subjective.length).toBeGreaterThanOrEqual(20);
  });

  it("gives every lesson complete teaching material, not filler", () => {
    const titles = new Set<string>();
    const summaries = new Set<string>();
    for (const lesson of LEARNING_LESSONS) {
      expect(lesson.title.trim().length).toBeGreaterThan(3);
      expect(summaries.has(lesson.title + "|" + lesson.summary)).toBe(false);
      titles.add(lesson.title);
      summaries.add(lesson.title + "|" + lesson.summary);

      expect(lesson.objectives.length).toBeGreaterThanOrEqual(2);
      expect(lesson.materi.length).toBeGreaterThanOrEqual(3);
      expect(lesson.concepts.length).toBeGreaterThanOrEqual(2);
      expect(lesson.examples.length).toBeGreaterThanOrEqual(1);
      for (const example of lesson.examples) {
        expect(example.answer.trim().length).toBeGreaterThan(10);
        expect(example.analysis.trim().length).toBeGreaterThan(10);
      }
      expect(lesson.commonMistakes.length).toBeGreaterThanOrEqual(1);
      expect(lesson.activities.length).toBeGreaterThanOrEqual(3);
      expect(lesson.summaryPoints.length).toBeGreaterThanOrEqual(2);
      expect(lesson.application.challenge.trim().length).toBeGreaterThan(5);
      expect(lesson.application.reflection.trim().length).toBeGreaterThan(5);
      expect(lesson.estimatedMinutes).toBeGreaterThan(0);

      for (const activity of lesson.activities) {
        expect(activity.instruction.trim().length).toBeGreaterThan(5);
        expect(activity.required).toBe(true);
        if (activity.type === "choose_best") {
          expect(activity.options.length).toBeGreaterThanOrEqual(3);
        }
      }
    }
    expect(titles.size).toBe(LEARNING_LESSONS.length);
  });

  it("validates unlock order linearly across worlds", () => {
    expect([...computeUnlockedLessonKeys(new Set())]).toEqual([LEARNING_LESSONS[0]!.key]);
    const firstTwo = LEARNING_LESSONS.slice(0, 2).map((lesson) => lesson.key);
    expect([...computeUnlockedLessonKeys(new Set([firstTwo[0]!]))]).toEqual([
      firstTwo[0]!,
      firstTwo[1]!
    ]);
    const allButLast = LEARNING_LESSONS.slice(0, -1).map((lesson) => lesson.key);
    expect(getFirstIncompleteLessonKey(new Set(allButLast))).toBe(
      LEARNING_LESSONS.at(-1)!.key
    );
    expect(getNextLessonKey(LEARNING_LESSONS[0]!.key)).toBe(LEARNING_LESSONS[1]!.key);
    expect(getNextLessonKey(LEARNING_LESSONS.at(-1)!.key)).toBeNull();
  });
});

describe("Learning activity sanitization and grading", () => {
  it("never leaks answer keys, feedback, explanations, or model answers before submit", () => {
    const forbiddenKeys = [
      "correctOptionId",
      "correctOptionIds",
      "correctOrder",
      "betterOptionId",
      "feedback",
      "score",
      "consequence",
      "explanation",
      "modelAnswer",
      "analysis"
    ];
    for (const lesson of LEARNING_LESSONS) {
      const sanitized = sanitizeLesson(lesson);
      const sanitizedActivities = sanitized.activities as Array<Record<string, unknown>>;
      expect(sanitizedActivities).toHaveLength(lesson.activities.length);
      lesson.activities.forEach((activity, index) => {
        const safe = sanitizedActivities[index]!;
        const keys = collectKeys(safe);
        for (const forbidden of forbiddenKeys) {
          expect(keys.has(forbidden), `${activity.key} leaked ${forbidden}`).toBe(false);
        }
        const serialized = JSON.stringify(safe);
        for (const secret of collectStringsFromActivity(activity)) {
          expect(serialized.includes(JSON.stringify(secret).slice(1, -1))).toBe(false);
        }
      });
    }
  });

  it("grades every objective activity correctly and scores the correct answer at 100", () => {
    for (const lesson of LEARNING_LESSONS) {
      for (const activity of lesson.activities) {
        const response = correctResponseFor(activity);
        const graded = validateAndGradeResponse(activity, response);
        if (isObjectiveActivity(activity.type)) {
          expect(graded.score, activity.key).toBe(100);
          expect(graded.isCorrect, activity.key).toBe(true);
          expect(graded.maxScore).toBe(100);
          expect(graded.result.scored).toBe(true);
        } else {
          expect(graded.score, activity.key).toBeNull();
          expect(graded.isCorrect, activity.key).toBeNull();
          expect(graded.maxScore, activity.key).toBeNull();
          expect(graded.result.scored).toBe(false);
          expect(graded.result.grading).not.toBe("ai");
        }
      }
    }
  });

  it("gives partial credit for build_answer and spot_mistake and penalizes wrong choices", () => {
    const build = LEARNING_LESSONS.flatMap((lesson) => lesson.activities).find(
      (activity): activity is Extract<Activity, { type: "build_answer" }> =>
        activity.type === "build_answer"
    )!;
    expect(build).toBeDefined();
    const swapped = [...build.correctOrder];
    [swapped[0], swapped[1]] = [swapped[1]!, swapped[0]!];
    const partial = validateAndGradeResponse(build, { order: swapped });
    expect(partial.score).toBeGreaterThan(0);
    expect(partial.score).toBeLessThan(100);
    expect(partial.isCorrect).toBe(false);

    const spot = LEARNING_LESSONS.flatMap((lesson) => lesson.activities).find(
      (activity): activity is Extract<Activity, { type: "spot_mistake" }> =>
        activity.type === "spot_mistake"
    )!;
    const wrongOption = spot.options.find(
      (option) => !spot.correctOptionIds.includes(option.id)
    );
    if (wrongOption) {
      const withExtra = validateAndGradeResponse(spot, {
        option_ids: [...spot.correctOptionIds, wrongOption.id]
      });
      expect(withExtra.isCorrect).toBe(false);
      expect(withExtra.score).toBeLessThan(100);
    }

    const scored = LEARNING_LESSONS.flatMap((lesson) => lesson.activities).find(
      (activity): activity is Extract<Activity, { type: "what_would_you_say" }> =>
        activity.type === "what_would_you_say"
    )!;
    const worst = [...scored.options].sort((a, b) => a.score - b.score)[0]!;
    const bad = validateAndGradeResponse(scored, { option_id: worst.id });
    expect(bad.isCorrect).toBe(worst.score === 100);
    expect(bad.score).toBe(worst.score);
    expect(Array.isArray(bad.result.options)).toBe(true);
  });

  it("rejects malformed or too-short responses with validation errors", () => {
    const practice = LEARNING_LESSONS.flatMap((lesson) => lesson.activities).find(
      (activity): activity is Extract<Activity, { type: "independent_practice" }> =>
        activity.type === "independent_practice"
    )!;
    expect(() => validateAndGradeResponse(practice, { text: "terlalu pendek" })).toThrow();
    expect(() => validateAndGradeResponse(practice, {})).toThrow();

    const choose = LEARNING_LESSONS.flatMap((lesson) => lesson.activities).find(
      (activity): activity is Extract<Activity, { type: "choose_best" }> =>
        activity.type === "choose_best"
    )!;
    expect(() => validateAndGradeResponse(choose, { option_id: "tidak-ada" })).toThrow();
    expect(() => validateAndGradeResponse(choose, {})).toThrow();
  });

  it("keeps sanitized activity free from fields added after submit", () => {
    const sample = LEARNING_LESSONS[0]!.activities[0]!;
    const safe = sanitizeActivity(sample);
    expect(safe.key).toBe(sample.key);
    expect(JSON.stringify(safe)).not.toContain("feedback");
  });
});

/** Teks rahasia khas satu aktivitas yang tidak boleh terlihat sebelum submit. */
function collectStringsFromActivity(activity: Activity): string[] {
  const strings: string[] = [];
  switch (activity.type) {
    case "choose_best":
      for (const option of activity.options) strings.push(option.feedback);
      break;
    case "spot_mistake":
      for (const option of activity.options) strings.push(option.feedback);
      break;
    case "build_answer":
      strings.push(activity.explanation);
      break;
    case "compare_answers":
      strings.push(activity.explanation);
      for (const answer of activity.answers) strings.push(answer.analysis);
      break;
    case "what_would_you_say":
    case "scenario_challenge":
      strings.push(activity.explanation);
      for (const option of activity.options) {
        strings.push(option.feedback, option.consequence);
      }
      break;
    case "independent_practice":
      strings.push(activity.modelAnswer);
      break;
    case "reflection":
      break;
  }
  return strings.filter((text) => text.trim().length >= 12);
}
