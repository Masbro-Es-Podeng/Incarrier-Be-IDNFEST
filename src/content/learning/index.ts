import { WORLDS, WORLD_BY_KEY } from "./worlds.js";
import type { Activity, LessonContent, WorldContent } from "./types.js";
import { interviewBasicsLessons } from "./lessons/w01-interview-basics.js";
import { firstImpressionLessons } from "./lessons/w02-first-impression.js";
import { masterQuestionsLessons } from "./lessons/w03-master-the-questions.js";
import { buildYourStoryLessons } from "./lessons/w04-build-your-story.js";
import { behavioralArenaLessons } from "./lessons/w05-behavioral-arena.js";
import { thinkOnYourFeetLessons } from "./lessons/w06-think-on-your-feet.js";
import { speakWithConfidenceLessons } from "./lessons/w07-speak-with-confidence.js";
import { toughQuestionsLessons } from "./lessons/w08-tough-questions.js";
import { interviewClosingLessons } from "./lessons/w09-interview-closing.js";
import { interviewArenaLessons } from "./lessons/w10-the-interview-arena.js";
import { validateLearningPackage } from "./validate.js";

export * from "./types.js";
export { WORLDS, WORLD_BY_KEY } from "./worlds.js";
export { validateLearningPackage } from "./validate.js";

/**
 * Versi paket konten. Naikkan saat ada perubahan bermakna pada paket;
 * percobaan dan hasil lama tetap tersimpan dengan versi masing-masing.
 */
export const CONTENT_VERSION = "1.0.0";

const LESSONS_BY_WORLD: ReadonlyMap<string, LessonContent[]> = new Map<string, LessonContent[]>([
  ["interview-basics", interviewBasicsLessons],
  ["first-impression", firstImpressionLessons],
  ["master-the-questions", masterQuestionsLessons],
  ["build-your-story", buildYourStoryLessons],
  ["behavioral-arena", behavioralArenaLessons],
  ["think-on-your-feet", thinkOnYourFeetLessons],
  ["speak-with-confidence", speakWithConfidenceLessons],
  ["tough-questions", toughQuestionsLessons],
  ["interview-closing", interviewClosingLessons],
  ["the-interview-arena", interviewArenaLessons]
]);

/** Semua lesson dalam urutan jalur: dunia 1 → dunia 10, lesson 1 → terakhir. */
export const LEARNING_LESSONS: LessonContent[] = WORLDS.flatMap((world) => {
  const list = LESSONS_BY_WORLD.get(world.key) ?? [];
  return [...list].sort((a, b) => a.order - b.order);
});

export const LESSON_BY_KEY: ReadonlyMap<string, LessonContent> = new Map(
  LEARNING_LESSONS.map((lesson) => [lesson.key, lesson])
);

export const LESSON_INDEX_BY_KEY: ReadonlyMap<string, number> = new Map(
  LEARNING_LESSONS.map((lesson, index) => [lesson.key, index])
);

export function getLessonByKey(key: string): LessonContent | undefined {
  return LESSON_BY_KEY.get(key);
}

export function getWorldByKey(key: string): WorldContent | undefined {
  return WORLD_BY_KEY.get(key);
}

export function getWorldLessons(worldKey: string): LessonContent[] {
  if (!WORLD_BY_KEY.has(worldKey)) return [];
  return LEARNING_LESSONS.filter((lesson) => lesson.worldKey === worldKey);
}

export function getWorldLessonKeys(worldKey: string): string[] {
  return getWorldLessons(worldKey).map((lesson) => lesson.key);
}

export function getOrderedLessonKeys(): string[] {
  return LEARNING_LESSONS.map((lesson) => lesson.key);
}

export function getActivityByKey(lesson: LessonContent, activityKey: string): Activity | undefined {
  return lesson.activities.find((activity) => activity.key === activityKey);
}

export function getNextLessonKey(lessonKey: string): string | null {
  const index = LESSON_INDEX_BY_KEY.get(lessonKey);
  if (index === undefined) return null;
  return LEARNING_LESSONS[index + 1]?.key ?? null;
}

/**
 * Urutan buka kunci bersifat linear:
 * - lesson pertama selalu terbuka;
 * - lesson berikutnya terbuka setelah lesson sebelumnya selesai;
 * - dunia baru terbuka setelah semua lesson dunia sebelumnya selesai
 *   (otomatis terpenuhi oleh aturan linear karena lesson pertama dunia baru
 *   berada tepat setelah lesson terakhir dunia sebelumnya).
 */
export function computeUnlockedLessonKeys(completedLessonKeys: Iterable<string>): Set<string> {
  const completed = new Set(completedLessonKeys);
  const unlocked = new Set<string>();
  let allPreviousCompleted = true;
  for (const lesson of LEARNING_LESSONS) {
    if (allPreviousCompleted) unlocked.add(lesson.key);
    if (!completed.has(lesson.key)) allPreviousCompleted = false;
  }
  return unlocked;
}

export function getFirstIncompleteLessonKey(completedLessonKeys: Iterable<string>): string | null {
  const completed = new Set(completedLessonKeys);
  for (const lesson of LEARNING_LESSONS) {
    if (!completed.has(lesson.key)) return lesson.key;
  }
  return null;
}

export function getLearningContentStats() {
  const activities = LEARNING_LESSONS.flatMap((lesson) => lesson.activities);
  return {
    contentVersion: CONTENT_VERSION,
    worlds: WORLDS.length,
    lessons: LEARNING_LESSONS.length,
    activities: activities.length
  };
}

export function validateLearningContent() {
  return validateLearningPackage(WORLDS, LEARNING_LESSONS);
}
