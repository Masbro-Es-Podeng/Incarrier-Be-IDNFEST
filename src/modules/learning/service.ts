import { and, desc, eq, inArray, sql } from "drizzle-orm";
import {
  CONTENT_VERSION,
  LEARNING_LESSONS,
  LESSON_BY_KEY,
  WORLDS,
  WORLD_BY_KEY,
  computeUnlockedLessonKeys,
  getActivityByKey,
  getFirstIncompleteLessonKey,
  getNextLessonKey,
  getWorldLessons,
  isObjectiveActivity
} from "../../content/learning/index.js";
import type { LessonContent, WorldContent } from "../../content/learning/index.js";
import { db, type DbClient } from "../../db/client.js";
import {
  learningActivityAttempts,
  learningLessonRuns
} from "../../db/schema/learning.js";
import { AppError } from "../../lib/errors.js";
import { recordActivity } from "../../services/activity.js";
import { validateAndGradeResponse } from "./grading.js";
import { sanitizeLesson, sanitizeWorld } from "./sanitize.js";

export type RunRow = typeof learningLessonRuns.$inferSelect;
export type AttemptRow = typeof learningActivityAttempts.$inferSelect;

const TOTAL_ACTIVITIES = LEARNING_LESSONS.reduce(
  (sum, lesson) => sum + lesson.activities.length,
  0
);

const SCORE_NOTE =
  "Skor dihitung hanya dari aktivitas objektif (pilihan, urutan, dan analisis jawaban). Latihan mandiri dan refleksi tidak dinilai otomatis dan tidak diberi skor.";

/* ------------------------------------------------------------------ */
/* Error helpers                                                       */
/* ------------------------------------------------------------------ */

function toIso(date: Date | null | undefined): string | null {
  return date ? date.toISOString() : null;
}

function getLessonOrThrow(lessonKey: string): LessonContent {
  const lesson = LESSON_BY_KEY.get(lessonKey);
  if (!lesson) {
    throw new AppError("LESSON_NOT_FOUND", 404, "Lesson tidak ditemukan.");
  }
  return lesson;
}

function getPreviousLesson(lessonKey: string): LessonContent | null {
  const index = LEARNING_LESSONS.findIndex((lesson) => lesson.key === lessonKey);
  if (index <= 0) return null;
  return LEARNING_LESSONS[index - 1] ?? null;
}

function lessonLockedError(lessonKey: string): AppError {
  const previous = getPreviousLesson(lessonKey);
  return new AppError(
    "LESSON_LOCKED",
    409,
    "Lesson ini masih terkunci. Selesaikan lesson sebelumnya terlebih dahulu.",
    {
      details: {
        lesson_key: lessonKey,
        required_lesson_key: previous?.key ?? null,
        required_lesson_title: previous?.title ?? null,
        required_world_key: previous?.worldKey ?? null
      }
    }
  );
}

function isUniqueViolation(error: unknown): boolean {
  const candidate = error as { code?: string; cause?: { code?: string } } | null;
  return candidate?.code === "23505" || candidate?.cause?.code === "23505";
}

/* ------------------------------------------------------------------ */
/* Serialization helpers                                               */
/* ------------------------------------------------------------------ */

export function serializeRun(run: RunRow, lesson?: LessonContent) {
  const currentLessonVersion = lesson?.version ?? run.lessonVersion;
  return {
    id: run.id,
    lesson_key: run.lessonKey,
    world_key: run.worldKey,
    status: run.status,
    run_number: run.runNumber,
    content_version: run.contentVersion,
    lesson_version: run.lessonVersion,
    current_content_version: CONTENT_VERSION,
    current_lesson_version: currentLessonVersion,
    content_updated:
      run.lessonVersion !== currentLessonVersion || run.contentVersion !== CONTENT_VERSION,
    last_activity_key: run.lastActivityKey,
    is_repeat: run.runNumber > 1,
    started_at: run.startedAt.toISOString(),
    completed_at: toIso(run.completedAt),
    created_at: run.createdAt.toISOString(),
    updated_at: run.updatedAt.toISOString()
  };
}

function attemptMeta(attempt: AttemptRow) {
  return {
    id: attempt.id,
    activity_key: attempt.activityKey,
    activity_type: attempt.activityType,
    attempt_number: attempt.attemptNumber,
    response: attempt.response,
    is_correct: attempt.isCorrect,
    score: attempt.score,
    max_score: attempt.maxScore,
    created_at: attempt.createdAt.toISOString()
  };
}

/**
 * Membangun ulang tampilan hasil sebuah attempt dari respons tersimpan.
 * Jika konten sudah berubah dan aktivitas tidak lagi cocok, skor tersimpan
 * tetap ditampilkan tanpa mengarang pembahasan baru.
 */
export function buildAttemptResult(
  lesson: LessonContent | undefined,
  attempt: AttemptRow
): Record<string, unknown> {
  const activity = lesson ? getActivityByKey(lesson, attempt.activityKey) : undefined;
  if (activity) {
    try {
      const graded = validateAndGradeResponse(activity, attempt.response);
      return {
        ...graded.result,
        is_correct: attempt.isCorrect,
        score: attempt.score,
        max_score: attempt.maxScore
      };
    } catch {
      // fall through to the stored-attempt fallback below
    }
  }
  return {
    activity_key: attempt.activityKey,
    activity_type: attempt.activityType,
    scored: attempt.score !== null,
    is_correct: attempt.isCorrect,
    score: attempt.score,
    max_score: attempt.maxScore,
    unavailable_details: true,
    note: "Rincian pembahasan tidak tersedia untuk versi materi ini. Skor dan jawabanmu tetap tersimpan."
  };
}

export function attemptView(lesson: LessonContent | undefined, attempt: AttemptRow) {
  return {
    ...attemptMeta(attempt),
    result: buildAttemptResult(lesson, attempt)
  };
}

export function latestAttemptMap(attempts: AttemptRow[]): Map<string, AttemptRow> {
  const sorted = [...attempts].sort(
    (a, b) =>
      a.createdAt.getTime() - b.createdAt.getTime() || a.attemptNumber - b.attemptNumber
  );
  const map = new Map<string, AttemptRow>();
  for (const attempt of sorted) {
    map.set(attempt.activityKey, attempt);
  }
  return map;
}

export function computeScoreSummary(attempts: AttemptRow[]) {
  const latest = latestAttemptMap(attempts);
  let earned = 0;
  let max = 0;
  let scoredActivities = 0;
  let unscoredActivities = 0;
  for (const attempt of latest.values()) {
    if (attempt.score !== null && attempt.maxScore !== null) {
      earned += attempt.score;
      max += attempt.maxScore;
      scoredActivities += 1;
    } else {
      unscoredActivities += 1;
    }
  }
  return {
    earned,
    max,
    percent: max > 0 ? Math.round((earned / max) * 100) : null,
    scored_activities: scoredActivities,
    unscored_activities: unscoredActivities
  };
}

function attemptCountMap(attempts: AttemptRow[]): Map<string, number> {
  const counts = new Map<string, number>();
  for (const attempt of attempts) {
    counts.set(attempt.activityKey, (counts.get(attempt.activityKey) ?? 0) + 1);
  }
  return counts;
}

function buildActivityStates(lesson: LessonContent, attempts: AttemptRow[]) {
  const latest = latestAttemptMap(attempts);
  const counts = attemptCountMap(attempts);
  const states = lesson.activities.map((activity) => {
    const latestAttempt = latest.get(activity.key);
    return {
      activity_key: activity.key,
      activity_type: activity.type,
      attempt_count: counts.get(activity.key) ?? 0,
      latest_attempt: latestAttempt ? attemptView(lesson, latestAttempt) : null
    };
  });
  const knownKeys = new Set(lesson.activities.map((activity) => activity.key));
  const legacyStates = [...latest.values()]
    .filter((attempt) => !knownKeys.has(attempt.activityKey))
    .map((attempt) => ({
      activity_key: attempt.activityKey,
      activity_type: attempt.activityType,
      attempt_count: counts.get(attempt.activityKey) ?? 0,
      latest_attempt: attemptView(lesson, attempt)
    }));
  return { states, legacyStates };
}

function getRunProgress(lesson: LessonContent, attempts: AttemptRow[]) {
  const attemptedKeys = new Set(attempts.map((attempt) => attempt.activityKey));
  const pending = lesson.activities.find((activity) => !attemptedKeys.has(activity.key));
  const completedActivities = lesson.activities.filter((activity) =>
    attemptedKeys.has(activity.key)
  ).length;
  return {
    completed_activities: completedActivities,
    total_activities: lesson.activities.length,
    ready_to_complete: pending === undefined,
    next_activity_key: pending?.key ?? null
  };
}

/* ------------------------------------------------------------------ */
/* State computation                                                   */
/* ------------------------------------------------------------------ */

async function loadUserRuns(userId: string, client: DbClient = db): Promise<RunRow[]> {
  return client
    .select()
    .from(learningLessonRuns)
    .where(eq(learningLessonRuns.userId, userId))
    .orderBy(desc(learningLessonRuns.updatedAt), desc(learningLessonRuns.createdAt));
}

export type LessonState = {
  key: string;
  world_key: string;
  order: number;
  title: string;
  summary: string;
  estimated_minutes: number;
  activity_count: number;
  unlocked: boolean;
  completed: boolean;
  in_progress: boolean;
  status: "locked" | "available" | "in_progress" | "completed";
  active_run_id: string | null;
  active_run_number: number | null;
  latest_completed_run_id: string | null;
  completed_at: string | null;
  last_activity_at: string | null;
  runs_count: number;
  content_updated: boolean;
  requires_lesson_key: string | null;
};

function buildLessonStates(runs: RunRow[]) {
  const completedKeys = new Set(
    runs.filter((run) => run.status === "completed").map((run) => run.lessonKey)
  );
  const unlockedKeys = computeUnlockedLessonKeys(completedKeys);

  const runsByLesson = new Map<string, RunRow[]>();
  for (const run of runs) {
    const list = runsByLesson.get(run.lessonKey) ?? [];
    list.push(run);
    runsByLesson.set(run.lessonKey, list);
  }

  const statesByLesson = new Map<string, LessonState>();
  for (const lesson of LEARNING_LESSONS) {
    const lessonRuns = runsByLesson.get(lesson.key) ?? [];
    const activeRun = lessonRuns.find((run) => run.status === "in_progress");
    const completedRuns = lessonRuns
      .filter((run) => run.status === "completed")
      .sort(
        (a, b) =>
          (b.completedAt?.getTime() ?? 0) - (a.completedAt?.getTime() ?? 0)
      );
    const latestCompleted = completedRuns[0];
    const completed = latestCompleted !== undefined;
    const unlocked = unlockedKeys.has(lesson.key);
    const status: LessonState["status"] = completed
      ? "completed"
      : activeRun
        ? "in_progress"
        : unlocked
          ? "available"
          : "locked";
    const latestActivityAt = lessonRuns.reduce<Date | null>((latest, run) => {
      if (!latest || run.updatedAt.getTime() > latest.getTime()) return run.updatedAt;
      return latest;
    }, null);
    const contentUpdated = latestCompleted
      ? latestCompleted.lessonVersion !== lesson.version ||
        latestCompleted.contentVersion !== CONTENT_VERSION
      : false;
    const previous = unlocked ? null : getPreviousLesson(lesson.key);

    statesByLesson.set(lesson.key, {
      key: lesson.key,
      world_key: lesson.worldKey,
      order: lesson.order,
      title: lesson.title,
      summary: lesson.summary,
      estimated_minutes: lesson.estimatedMinutes,
      activity_count: lesson.activities.length,
      unlocked,
      completed,
      in_progress: activeRun !== undefined,
      status,
      active_run_id: activeRun?.id ?? null,
      active_run_number: activeRun?.runNumber ?? null,
      latest_completed_run_id: latestCompleted?.id ?? null,
      completed_at: toIso(latestCompleted?.completedAt),
      last_activity_at: toIso(latestActivityAt),
      runs_count: lessonRuns.length,
      content_updated: contentUpdated,
      requires_lesson_key: previous?.key ?? null
    });
  }

  return { statesByLesson, completedKeys };
}

type WorldState = ReturnType<typeof buildWorldState>;

function buildWorldState(world: WorldContent, statesByLesson: Map<string, LessonState>) {
  const lessons = getWorldLessons(world.key)
    .map((lesson) => statesByLesson.get(lesson.key))
    .filter((state): state is LessonState => state !== undefined);
  const completedLessons = lessons.filter((lesson) => lesson.completed).length;
  const unlocked = lessons.length > 0 && (lessons[0]?.unlocked ?? false);
  const anyInProgress = lessons.some((lesson) => lesson.in_progress);
  const status: "locked" | "available" | "in_progress" | "completed" =
    completedLessons === lessons.length && lessons.length > 0
      ? "completed"
      : !unlocked
        ? "locked"
        : anyInProgress || completedLessons > 0
          ? "in_progress"
          : "available";
  return {
    ...sanitizeWorld(world),
    total_lessons: lessons.length,
    completed_lessons: completedLessons,
    progress_percent:
      lessons.length > 0 ? Math.round((completedLessons / lessons.length) * 100) : 0,
    unlocked,
    status,
    lessons
  };
}

function summarizeWorld(world: WorldState) {
  const { lessons: _lessons, ...meta } = world;
  return meta;
}

/* ------------------------------------------------------------------ */
/* Continue & recent activity                                          */
/* ------------------------------------------------------------------ */

export type ContinueInfo = {
  mode: "resume" | "start";
  run_id: string | null;
  lesson_key: string;
  world_key: string;
  lesson_title: string;
  world_title: string;
  completed_activities: number;
  total_activities: number;
  next_activity_key: string | null;
  ready_to_complete: boolean;
  updated_at: string | null;
};

export async function getContinueInfo(
  userId: string,
  runsInput?: RunRow[],
  statesInput?: Map<string, LessonState>
): Promise<ContinueInfo | null> {
  const runs = runsInput ?? (await loadUserRuns(userId));
  const activeRun = runs.find(
    (run) => run.status === "in_progress" && LESSON_BY_KEY.has(run.lessonKey)
  );

  if (activeRun) {
    const lesson = LESSON_BY_KEY.get(activeRun.lessonKey);
    if (lesson) {
      const attemptedRows = await db
        .selectDistinct({ activityKey: learningActivityAttempts.activityKey })
        .from(learningActivityAttempts)
        .where(eq(learningActivityAttempts.runId, activeRun.id));
      const attempted = new Set(attemptedRows.map((row) => row.activityKey));
      const pending = lesson.activities.find((activity) => !attempted.has(activity.key));
      const world = WORLD_BY_KEY.get(lesson.worldKey);
      return {
        mode: "resume",
        run_id: activeRun.id,
        lesson_key: lesson.key,
        world_key: lesson.worldKey,
        lesson_title: lesson.title,
        world_title: world?.title ?? lesson.worldKey,
        completed_activities: lesson.activities.filter((activity) =>
          attempted.has(activity.key)
        ).length,
        total_activities: lesson.activities.length,
        next_activity_key: pending?.key ?? null,
        ready_to_complete: pending === undefined,
        updated_at: activeRun.updatedAt.toISOString()
      };
    }
  }

  const statesByLesson = statesInput ?? buildLessonStates(runs).statesByLesson;
  const nextLesson =
    LEARNING_LESSONS.find((lesson) => !statesByLesson.get(lesson.key)?.completed) ?? null;
  if (!nextLesson) return null;
  const world = WORLD_BY_KEY.get(nextLesson.worldKey);
  return {
    mode: "start",
    run_id: null,
    lesson_key: nextLesson.key,
    world_key: nextLesson.worldKey,
    lesson_title: nextLesson.title,
    world_title: world?.title ?? nextLesson.worldKey,
    completed_activities: 0,
    total_activities: nextLesson.activities.length,
    next_activity_key: nextLesson.activities[0]?.key ?? null,
    ready_to_complete: false,
    updated_at: null
  };
}

export async function getRecentLearningActivity(userId: string, limit = 5) {
  const rows = await db
    .select({
      id: learningActivityAttempts.id,
      runId: learningActivityAttempts.runId,
      activityKey: learningActivityAttempts.activityKey,
      activityType: learningActivityAttempts.activityType,
      attemptNumber: learningActivityAttempts.attemptNumber,
      isCorrect: learningActivityAttempts.isCorrect,
      score: learningActivityAttempts.score,
      maxScore: learningActivityAttempts.maxScore,
      createdAt: learningActivityAttempts.createdAt,
      lessonKey: learningLessonRuns.lessonKey,
      worldKey: learningLessonRuns.worldKey,
      runNumber: learningLessonRuns.runNumber
    })
    .from(learningActivityAttempts)
    .innerJoin(
      learningLessonRuns,
      eq(learningActivityAttempts.runId, learningLessonRuns.id)
    )
    .where(eq(learningActivityAttempts.userId, userId))
    .orderBy(desc(learningActivityAttempts.createdAt))
    .limit(limit);

  return rows.map((row) => {
    const lesson = LESSON_BY_KEY.get(row.lessonKey);
    const activity = lesson ? getActivityByKey(lesson, row.activityKey) : undefined;
    const world = WORLD_BY_KEY.get(row.worldKey);
    return {
      run_id: row.runId,
      lesson_key: row.lessonKey,
      lesson_title: lesson?.title ?? row.lessonKey,
      world_key: row.worldKey,
      world_title: world?.title ?? row.worldKey,
      activity_key: row.activityKey,
      activity_type: row.activityType,
      activity_instruction: activity?.instruction ?? null,
      attempt_number: row.attemptNumber,
      run_number: row.runNumber,
      is_correct: row.isCorrect,
      score: row.score,
      max_score: row.maxScore,
      created_at: row.createdAt.toISOString()
    };
  });
}

/* ------------------------------------------------------------------ */
/* Path, world, lesson views                                           */
/* ------------------------------------------------------------------ */

export async function getLearningPath(userId: string) {
  const runs = await loadUserRuns(userId);
  const { statesByLesson, completedKeys } = buildLessonStates(runs);
  const worlds = WORLDS.map((world) => buildWorldState(world, statesByLesson));
  const lessons = LEARNING_LESSONS.map((lesson) => statesByLesson.get(lesson.key)!);
  const completedLessons = lessons.filter((lesson) => lesson.completed).length;
  const inProgressLessons = lessons.filter(
    (lesson) => lesson.in_progress && !lesson.completed
  ).length;
  const completedWorlds = worlds.filter((world) => world.status === "completed").length;
  const continueInfo = await getContinueInfo(userId, runs, statesByLesson);

  return {
    content_version: CONTENT_VERSION,
    summary: {
      total_worlds: WORLDS.length,
      total_lessons: LEARNING_LESSONS.length,
      total_activities: TOTAL_ACTIVITIES,
      completed_lessons: completedLessons,
      in_progress_lessons: inProgressLessons,
      not_started_lessons: LEARNING_LESSONS.length - completedLessons - inProgressLessons,
      completed_worlds: completedWorlds,
      progress_percent:
        LEARNING_LESSONS.length > 0
          ? Math.round((completedLessons / LEARNING_LESSONS.length) * 100)
          : 0,
      next_lesson_key: getFirstIncompleteLessonKey(completedKeys)
    },
    continue: continueInfo,
    worlds
  };
}

export async function getWorldDetail(userId: string, worldKey: string) {
  const world = WORLD_BY_KEY.get(worldKey);
  if (!world) {
    throw new AppError("WORLD_NOT_FOUND", 404, "Dunia belajar tidak ditemukan.");
  }
  const runs = await loadUserRuns(userId);
  const { statesByLesson } = buildLessonStates(runs);
  const worldState = buildWorldState(world, statesByLesson);
  const { lessons, ...meta } = worldState;
  return {
    content_version: CONTENT_VERSION,
    world: meta,
    lessons
  };
}

export async function getLessonDetail(userId: string, lessonKey: string) {
  const lesson = getLessonOrThrow(lessonKey);
  const runs = await loadUserRuns(userId);
  const { statesByLesson } = buildLessonStates(runs);
  const state = statesByLesson.get(lesson.key);
  if (!state) {
    throw new AppError("LESSON_NOT_FOUND", 404, "Lesson tidak ditemukan.");
  }
  if (!state.unlocked) {
    throw lessonLockedError(lesson.key);
  }
  const world = WORLD_BY_KEY.get(lesson.worldKey);
  return {
    content_version: CONTENT_VERSION,
    world: world ? sanitizeWorld(world) : null,
    lesson: sanitizeLesson(lesson),
    state
  };
}

/* ------------------------------------------------------------------ */
/* Runs                                                                */
/* ------------------------------------------------------------------ */

export async function getOwnedRunOrThrow(
  userId: string,
  runId: string,
  client: DbClient = db
): Promise<RunRow> {
  const [run] = await client
    .select()
    .from(learningLessonRuns)
    .where(and(eq(learningLessonRuns.id, runId), eq(learningLessonRuns.userId, userId)))
    .limit(1);
  if (!run) {
    throw new AppError("RUN_NOT_FOUND", 404, "Sesi belajar tidak ditemukan.");
  }
  return run;
}

export async function startLessonRun(userId: string, lessonKey: string) {
  const lesson = getLessonOrThrow(lessonKey);
  const runs = await loadUserRuns(userId);
  const { statesByLesson } = buildLessonStates(runs);
  const state = statesByLesson.get(lesson.key);
  if (!state?.unlocked) {
    throw lessonLockedError(lesson.key);
  }

  const attemptStart = async (): Promise<{ run: RunRow; resumed: boolean }> =>
    db.transaction(async (tx) => {
      const [existing] = await tx
        .select()
        .from(learningLessonRuns)
        .where(
          and(
            eq(learningLessonRuns.userId, userId),
            eq(learningLessonRuns.lessonKey, lesson.key),
            eq(learningLessonRuns.status, "in_progress")
          )
        )
        .orderBy(desc(learningLessonRuns.updatedAt))
        .limit(1);
      if (existing) {
        return { run: existing, resumed: true };
      }

      const [maxRow] = await tx
        .select({
          maxRun: sql<number>`coalesce(max(${learningLessonRuns.runNumber}), 0)`
        })
        .from(learningLessonRuns)
        .where(
          and(
            eq(learningLessonRuns.userId, userId),
            eq(learningLessonRuns.lessonKey, lesson.key)
          )
        );
      const runNumber = Number(maxRow?.maxRun ?? 0) + 1;
      const now = new Date();
      const [created] = await tx
        .insert(learningLessonRuns)
        .values({
          userId,
          lessonKey: lesson.key,
          worldKey: lesson.worldKey,
          contentVersion: CONTENT_VERSION,
          lessonVersion: lesson.version,
          runNumber,
          status: "in_progress",
          lastActivityKey: null,
          startedAt: now,
          createdAt: now,
          updatedAt: now
        })
        .returning();
      await recordActivity(userId, tx);
      return { run: created!, resumed: false };
    });

  let outcome: { run: RunRow; resumed: boolean };
  try {
    outcome = await attemptStart();
  } catch (error) {
    if (isUniqueViolation(error)) {
      const [existing] = await db
        .select()
        .from(learningLessonRuns)
        .where(
          and(
            eq(learningLessonRuns.userId, userId),
            eq(learningLessonRuns.lessonKey, lesson.key),
            eq(learningLessonRuns.status, "in_progress")
          )
        )
        .orderBy(desc(learningLessonRuns.updatedAt))
        .limit(1);
      if (existing) {
        outcome = { run: existing, resumed: true };
      } else {
        throw error;
      }
    } else {
      throw error;
    }
  }

  return {
    status: outcome.resumed ? (200 as const) : (201 as const),
    resumed: outcome.resumed,
    run: serializeRun(outcome.run, lesson)
  };
}

export async function getRunDetail(userId: string, runId: string) {
  const run = await getOwnedRunOrThrow(userId, runId);
  const lesson = LESSON_BY_KEY.get(run.lessonKey);
  if (!lesson) {
    throw new AppError(
      "LESSON_NOT_FOUND",
      404,
      "Materi lesson untuk sesi belajar ini tidak ditemukan pada versi konten saat ini."
    );
  }
  const attempts = await db
    .select()
    .from(learningActivityAttempts)
    .where(eq(learningActivityAttempts.runId, run.id))
    .orderBy(learningActivityAttempts.createdAt, learningActivityAttempts.attemptNumber);
  const { states, legacyStates } = buildActivityStates(lesson, attempts);
  const world = WORLD_BY_KEY.get(lesson.worldKey);
  return {
    run: serializeRun(run, lesson),
    world: world ? sanitizeWorld(world) : null,
    lesson: sanitizeLesson(lesson),
    activity_states: states,
    legacy_activity_states: legacyStates,
    progress: getRunProgress(lesson, attempts),
    score: computeScoreSummary(attempts)
  };
}

async function loadAttemptsForRun(runId: string, client: DbClient = db) {
  return client
    .select()
    .from(learningActivityAttempts)
    .where(eq(learningActivityAttempts.runId, runId))
    .orderBy(learningActivityAttempts.createdAt, learningActivityAttempts.attemptNumber);
}

export async function submitActivityAttempt(
  userId: string,
  runId: string,
  activityKey: string,
  rawResponse: Record<string, unknown>,
  idempotencyKey: string | null
) {
  type TxOutcome = {
    replay: boolean;
    attempt: AttemptRow;
    run: RunRow;
    lesson: LessonContent;
    gradedResult?: Record<string, unknown>;
  };

  const runSubmit = async (): Promise<TxOutcome> =>
    db.transaction(async (tx) => {
      const [run] = await tx
        .select()
        .from(learningLessonRuns)
        .where(and(eq(learningLessonRuns.id, runId), eq(learningLessonRuns.userId, userId)))
        .for("update");
      if (!run) {
        throw new AppError("RUN_NOT_FOUND", 404, "Sesi belajar tidak ditemukan.");
      }
      if (run.status === "completed") {
        throw new AppError(
          "RUN_COMPLETED",
          409,
          "Sesi belajar ini sudah selesai. Mulai ulang lesson untuk mencoba lagi."
        );
      }
      const lesson = LESSON_BY_KEY.get(run.lessonKey);
      if (!lesson) {
        throw new AppError(
          "LESSON_NOT_FOUND",
          404,
          "Materi lesson untuk sesi belajar ini tidak ditemukan."
        );
      }
      const activity = getActivityByKey(lesson, activityKey);
      if (!activity) {
        throw new AppError(
          "ACTIVITY_NOT_FOUND",
          404,
          "Aktivitas tidak ditemukan pada lesson ini."
        );
      }

      if (idempotencyKey) {
        const [existing] = await tx
          .select()
          .from(learningActivityAttempts)
          .where(
            and(
              eq(learningActivityAttempts.runId, runId),
              eq(learningActivityAttempts.activityKey, activityKey),
              eq(learningActivityAttempts.idempotencyKey, idempotencyKey)
            )
          )
          .limit(1);
        if (existing) {
          return { replay: true, attempt: existing, run, lesson };
        }
      }

      const graded = validateAndGradeResponse(activity, rawResponse);

      const [maxRow] = await tx
        .select({
          maxNumber: sql<number>`coalesce(max(${learningActivityAttempts.attemptNumber}), 0)`
        })
        .from(learningActivityAttempts)
        .where(
          and(
            eq(learningActivityAttempts.runId, runId),
            eq(learningActivityAttempts.activityKey, activityKey)
          )
        );
      const attemptNumber = Number(maxRow?.maxNumber ?? 0) + 1;
      const now = new Date();
      const [created] = await tx
        .insert(learningActivityAttempts)
        .values({
          runId,
          userId,
          activityKey,
          activityType: activity.type,
          attemptNumber,
          response: graded.response,
          isCorrect: graded.isCorrect,
          score: graded.score,
          maxScore: graded.maxScore,
          idempotencyKey: idempotencyKey ?? null,
          createdAt: now
        })
        .returning();
      const [updatedRun] = await tx
        .update(learningLessonRuns)
        .set({ lastActivityKey: activityKey, updatedAt: now })
        .where(eq(learningLessonRuns.id, runId))
        .returning();
      await recordActivity(userId, tx);
      return {
        replay: false,
        attempt: created!,
        run: updatedRun ?? run,
        lesson,
        gradedResult: graded.result
      };
    });

  let outcome: TxOutcome;
  try {
    outcome = await runSubmit();
  } catch (error) {
    if (idempotencyKey && isUniqueViolation(error)) {
      const [existing] = await db
        .select()
        .from(learningActivityAttempts)
        .where(
          and(
            eq(learningActivityAttempts.runId, runId),
            eq(learningActivityAttempts.activityKey, activityKey),
            eq(learningActivityAttempts.idempotencyKey, idempotencyKey)
          )
        )
        .limit(1);
      if (existing) {
        const [run] = await db
          .select()
          .from(learningLessonRuns)
          .where(and(eq(learningLessonRuns.id, runId), eq(learningLessonRuns.userId, userId)))
          .limit(1);
        const lesson = LESSON_BY_KEY.get(run?.lessonKey ?? "");
        if (run && lesson) {
          outcome = { replay: true, attempt: existing, run, lesson };
        } else {
          throw error;
        }
      } else {
        throw error;
      }
    } else {
      throw error;
    }
  }

  const allAttempts = await loadAttemptsForRun(runId);
  const attempt = outcome.attempt;
  const result =
    outcome.gradedResult ??
    buildAttemptResult(outcome.lesson, attempt);

  return {
    status: outcome.replay ? (200 as const) : (201 as const),
    replay: outcome.replay,
    attempt: {
      ...attemptMeta(attempt),
      result: {
        ...result,
        is_correct: attempt.isCorrect,
        score: attempt.score,
        max_score: attempt.maxScore
      }
    },
    run: serializeRun(outcome.run, outcome.lesson),
    progress: getRunProgress(outcome.lesson, allAttempts),
    score: computeScoreSummary(allAttempts)
  };
}

export async function completeLessonRun(userId: string, runId: string) {
  const outcome = await db.transaction(async (tx) => {
    const [run] = await tx
      .select()
      .from(learningLessonRuns)
      .where(and(eq(learningLessonRuns.id, runId), eq(learningLessonRuns.userId, userId)))
      .for("update");
    if (!run) {
      throw new AppError("RUN_NOT_FOUND", 404, "Sesi belajar tidak ditemukan.");
    }
    if (run.status === "completed") {
      return { run, alreadyCompleted: true };
    }
    const lesson = LESSON_BY_KEY.get(run.lessonKey);
    if (!lesson) {
      throw new AppError(
        "LESSON_NOT_FOUND",
        404,
        "Materi lesson untuk sesi belajar ini tidak ditemukan."
      );
    }
    const attempts = await loadAttemptsForRun(run.id, tx);
    const attempted = new Set(attempts.map((attempt) => attempt.activityKey));
    const missing = lesson.activities
      .filter((activity) => activity.required && !attempted.has(activity.key))
      .map((activity) => activity.key);
    if (missing.length > 0) {
      throw new AppError(
        "ACTIVITIES_INCOMPLETE",
        409,
        "Selesaikan semua aktivitas lesson sebelum menandai lesson selesai.",
        { details: { missing_activity_keys: missing } }
      );
    }
    const now = new Date();
    const [updated] = await tx
      .update(learningLessonRuns)
      .set({ status: "completed", completedAt: now, updatedAt: now })
      .where(eq(learningLessonRuns.id, run.id))
      .returning();
    await recordActivity(userId, tx);
    return { run: updated ?? run, alreadyCompleted: false };
  });

  const result = await buildRunResult(outcome.run, LESSON_BY_KEY.get(outcome.run.lessonKey));
  return {
    already_completed: outcome.alreadyCompleted,
    run: serializeRun(outcome.run, LESSON_BY_KEY.get(outcome.run.lessonKey)),
    result
  };
}

/* ------------------------------------------------------------------ */
/* Results & history                                                   */
/* ------------------------------------------------------------------ */

export async function buildRunResult(
  run: RunRow,
  lesson: LessonContent | undefined
) {
  const attempts = await loadAttemptsForRun(run.id);
  const latest = latestAttemptMap(attempts);
  const counts = attemptCountMap(attempts);
  const world = WORLD_BY_KEY.get(run.worldKey);

  const activityEntries = lesson
    ? lesson.activities.map((activity) => {
        const latestAttempt = latest.get(activity.key);
        return {
          activity_key: activity.key,
          activity_type: activity.type,
          instruction: activity.instruction,
          is_objective: isObjectiveActivity(activity.type),
          attempt_count: counts.get(activity.key) ?? 0,
          latest_attempt: latestAttempt ? attemptView(lesson, latestAttempt) : null
        };
      })
    : [];

  const knownKeys = new Set(lesson?.activities.map((activity) => activity.key) ?? []);
  const legacyEntries = [...latest.values()]
    .filter((attempt) => !knownKeys.has(attempt.activityKey))
    .map((attempt) => ({
      activity_key: attempt.activityKey,
      activity_type: attempt.activityType,
      instruction: null,
      is_objective: attempt.score !== null,
      attempt_count: counts.get(attempt.activityKey) ?? 0,
      latest_attempt: attemptView(lesson, attempt)
    }));

  const allEntries = [...activityEntries, ...legacyEntries];
  const attemptedActivities = allEntries.filter(
    (entry) => entry.latest_attempt !== null
  ).length;
  const objectiveTotal = lesson
    ? lesson.activities.filter((activity) => isObjectiveActivity(activity.type)).length
    : 0;
  const objectiveAttempted = lesson
    ? lesson.activities.filter(
        (activity) => isObjectiveActivity(activity.type) && latest.has(activity.key)
      ).length
    : 0;
  const totalActivities = lesson ? lesson.activities.length : allEntries.length;
  const nextLessonKey = lesson ? getNextLessonKey(lesson.key) : null;
  const nextLesson = nextLessonKey ? LEARNING_LESSONS.find((item) => item.key === nextLessonKey) : null;

  return {
    lesson_key: run.lessonKey,
    world_key: run.worldKey,
    lesson_title: lesson?.title ?? run.lessonKey,
    world_title: world?.title ?? run.worldKey,
    run: serializeRun(run, lesson),
    run_id: run.id,
    run_number: run.runNumber,
    status: run.status,
    completed_at: toIso(run.completedAt),
    content_version: run.contentVersion,
    lesson_version: run.lessonVersion,
    current_content_version: CONTENT_VERSION,
    current_lesson_version: lesson?.version ?? run.lessonVersion,
    content_updated: lesson
      ? run.lessonVersion !== lesson.version || run.contentVersion !== CONTENT_VERSION
      : false,
    next_lesson_key: run.status === "completed" ? nextLessonKey : null,
    next_lesson_title: run.status === "completed" ? (nextLesson?.title ?? null) : null,
    next_world_key: run.status === "completed" ? (nextLesson?.worldKey ?? null) : null,
    is_last_lesson: nextLessonKey === null,
    score: computeScoreSummary(attempts),
    score_note: SCORE_NOTE,
    activity_summary: {
      total: totalActivities,
      attempted: attemptedActivities,
      objective_total: objectiveTotal,
      objective_attempted: objectiveAttempted,
      subjective_total: Math.max(0, totalActivities - objectiveTotal),
      subjective_attempted: Math.max(0, attemptedActivities - objectiveAttempted)
    },
    activities: allEntries
  };
}

export async function getRunResult(userId: string, runId: string) {
  const run = await getOwnedRunOrThrow(userId, runId);
  if (run.status !== "completed") {
    throw new AppError(
      "RUN_NOT_COMPLETED",
      409,
      "Selesaikan lesson terlebih dahulu untuk melihat hasilnya."
    );
  }
  return buildRunResult(run, LESSON_BY_KEY.get(run.lessonKey));
}

export async function getLessonResult(
  userId: string,
  lessonKey: string,
  runId?: string
) {
  getLessonOrThrow(lessonKey);
  if (runId) {
    const [run] = await db
      .select()
      .from(learningLessonRuns)
      .where(
        and(
          eq(learningLessonRuns.id, runId),
          eq(learningLessonRuns.userId, userId),
          eq(learningLessonRuns.lessonKey, lessonKey)
        )
      )
      .limit(1);
    if (!run) {
      throw new AppError("RUN_NOT_FOUND", 404, "Sesi belajar tidak ditemukan.");
    }
    if (run.status !== "completed") {
      throw new AppError(
        "RUN_NOT_COMPLETED",
        409,
        "Selesaikan lesson terlebih dahulu untuk melihat hasilnya."
      );
    }
    return buildRunResult(run, LESSON_BY_KEY.get(run.lessonKey));
  }
  const [run] = await db
    .select()
    .from(learningLessonRuns)
    .where(
      and(
        eq(learningLessonRuns.userId, userId),
        eq(learningLessonRuns.lessonKey, lessonKey),
        eq(learningLessonRuns.status, "completed")
      )
    )
    .orderBy(desc(learningLessonRuns.completedAt), desc(learningLessonRuns.runNumber))
    .limit(1);
  if (!run) {
    throw new AppError(
      "LESSON_RESULT_NOT_FOUND",
      404,
      "Lesson ini belum memiliki hasil. Selesaikan lesson terlebih dahulu."
    );
  }
  return buildRunResult(run, LESSON_BY_KEY.get(run.lessonKey));
}

export async function getLearningHistory(userId: string) {
  const runs = await db
    .select()
    .from(learningLessonRuns)
    .where(eq(learningLessonRuns.userId, userId))
    .orderBy(desc(learningLessonRuns.updatedAt), desc(learningLessonRuns.createdAt))
    .limit(100);

  const runIds = runs.map((run) => run.id);
  const attempts =
    runIds.length > 0
      ? await db
          .select()
          .from(learningActivityAttempts)
          .where(inArray(learningActivityAttempts.runId, runIds))
      : [];

  const attemptsByRun = new Map<string, AttemptRow[]>();
  for (const attempt of attempts) {
    const list = attemptsByRun.get(attempt.runId) ?? [];
    list.push(attempt);
    attemptsByRun.set(attempt.runId, list);
  }

  const items = runs.map((run) => {
    const lesson = LESSON_BY_KEY.get(run.lessonKey);
    const world = WORLD_BY_KEY.get(run.worldKey);
    const runAttempts = attemptsByRun.get(run.id) ?? [];
    const latest = latestAttemptMap(runAttempts);
    const totalActivities = lesson
      ? lesson.activities.length
      : new Set(runAttempts.map((attempt) => attempt.activityKey)).size;
    const attemptedActivities = lesson
      ? lesson.activities.filter((activity) => latest.has(activity.key)).length
      : latest.size;
    return {
      run_id: run.id,
      lesson_key: run.lessonKey,
      world_key: run.worldKey,
      lesson_title: lesson?.title ?? run.lessonKey,
      world_title: world?.title ?? run.worldKey,
      run_number: run.runNumber,
      status: run.status,
      content_version: run.contentVersion,
      lesson_version: run.lessonVersion,
      content_updated: lesson
        ? run.lessonVersion !== lesson.version || run.contentVersion !== CONTENT_VERSION
        : false,
      started_at: run.startedAt.toISOString(),
      completed_at: toIso(run.completedAt),
      created_at: run.createdAt.toISOString(),
      updated_at: run.updatedAt.toISOString(),
      attempt_count: runAttempts.length,
      completed_activities: attemptedActivities,
      total_activities: totalActivities,
      score: computeScoreSummary(runAttempts)
    };
  });

  return {
    content_version: CONTENT_VERSION,
    total: items.length,
    runs: items
  };
}

/* ------------------------------------------------------------------ */
/* Overview for dashboard / progress                                   */
/* ------------------------------------------------------------------ */

export async function getLearningOverview(userId: string) {
  const runs = await loadUserRuns(userId);
  const { statesByLesson, completedKeys } = buildLessonStates(runs);
  const lessons = LEARNING_LESSONS.map((lesson) => statesByLesson.get(lesson.key)!);
  const completedLessons = lessons.filter((lesson) => lesson.completed).length;
  const inProgressLessons = lessons.filter(
    (lesson) => lesson.in_progress && !lesson.completed
  ).length;
  const completedWorlds = WORLDS.filter((world) =>
    getWorldLessons(world.key).every((lesson) => statesByLesson.get(lesson.key)?.completed)
  ).length;
  const [continueInfo, recentActivity] = await Promise.all([
    getContinueInfo(userId, runs, statesByLesson),
    getRecentLearningActivity(userId, 5)
  ]);

  return {
    content_version: CONTENT_VERSION,
    stats: {
      total_worlds: WORLDS.length,
      total_lessons: LEARNING_LESSONS.length,
      total_activities: TOTAL_ACTIVITIES,
      lessons_completed: completedLessons,
      lessons_in_progress: inProgressLessons,
      lessons_not_started:
        LEARNING_LESSONS.length - completedLessons - inProgressLessons,
      worlds_completed: completedWorlds,
      progress_percent:
        LEARNING_LESSONS.length > 0
          ? Math.round((completedLessons / LEARNING_LESSONS.length) * 100)
          : 0,
      next_lesson_key: getFirstIncompleteLessonKey(completedKeys),
      total_runs: runs.length
    },
    continue: continueInfo,
    recent_activity: recentActivity
  };
}
