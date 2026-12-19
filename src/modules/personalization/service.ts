import { and, asc, desc, eq, inArray, isNull } from "drizzle-orm";
import { db } from "../../db/client.js";
import { env } from "../../config/env.js";
import {
  careerCatalog,
  careerRecommendationRuns,
  careerRecommendations,
  careerSkills,
  skills,
  userCareerPreferences,
  userTargetCareers
} from "../../db/schema/career.js";
import { modelManifests, rubricVersions } from "../../db/schema/governance.js";
import { interviewSessions, questionBank } from "../../db/schema/interview.js";
import {
  personalizationSnapshots,
  preparationRuns,
  preparationSteps
} from "../../db/schema/preparation.js";
import { userActivityDays, userProfiles } from "../../db/schema/profile.js";
import { riasecAttempts } from "../../db/schema/riasec.js";
import { userSkillProgress } from "../../db/schema/skills.js";
import { hashObject } from "../../lib/crypto.js";
import { AppError } from "../../lib/errors.js";
import { recordActivity } from "../../services/activity.js";
import { writeAuditLog } from "../../services/audit.js";
import { getRoutingState } from "../../services/routing-state.js";
import {
  RECOMMENDATION_ALGORITHM_VERSION,
  scoreCareers,
  type RecommendationCareerInput,
  type RecommendationSignals
} from "../career/recommendation.js";

const PERSONALIZATION_ALGORITHM_VERSION = "pers-v1";

type StepRow = typeof preparationSteps.$inferSelect;
type RunRow = typeof preparationRuns.$inferSelect;

export function formatPreparationStep(step: StepRow) {
  return {
    id: step.id,
    step_key: step.stepKey,
    step_order: step.stepOrder,
    status: step.status,
    progress_metadata: step.progressMetadataJson,
    retry_count: step.retryCount,
    error_code: step.errorCode,
    started_at: step.startedAt?.toISOString() ?? null,
    completed_at: step.completedAt?.toISOString() ?? null
  };
}

export function formatPreparationRun(run: RunRow, steps: StepRow[], cached = false) {
  const completedCount = steps.filter((s) => s.status === "completed").length;
  return {
    id: run.id,
    status: run.status,
    cached,
    context_fingerprint: run.contextFingerprint,
    personalization_snapshot_id: run.personalizationSnapshotId,
    error_code: run.errorCode,
    started_at: run.startedAt.toISOString(),
    completed_at: run.completedAt?.toISOString() ?? null,
    completed_steps: completedCount,
    total_steps: steps.length,
    steps: steps.map(formatPreparationStep)
  };
}

async function loadRecommendationInputs(userId: string) {
  const [profile] = await db
    .select()
    .from(userProfiles)
    .where(eq(userProfiles.userId, userId))
    .limit(1);

  const [latestRiasec] = await db
    .select()
    .from(riasecAttempts)
    .where(and(eq(riasecAttempts.userId, userId), eq(riasecAttempts.status, "submitted")))
    .orderBy(desc(riasecAttempts.submittedAt))
    .limit(1);

  const [prefs] = await db
    .select()
    .from(userCareerPreferences)
    .where(eq(userCareerPreferences.userId, userId))
    .limit(1);

  const skillProgressRows = await db
    .select({
      skillSlug: skills.slug,
      status: userSkillProgress.status,
      selfRating: userSkillProgress.selfRating
    })
    .from(userSkillProgress)
    .innerJoin(skills, eq(userSkillProgress.skillId, skills.id))
    .where(eq(userSkillProgress.userId, userId));

  const sessionRows = await db
    .select({
      careerSlug: interviewSessions.careerSlug,
      targetRole: interviewSessions.targetRole
    })
    .from(interviewSessions)
    .where(eq(interviewSessions.userId, userId));

  const riasecNormalized: Record<string, number> | null = latestRiasec?.scoresJson
    ? Object.fromEntries(
        Object.entries(latestRiasec.scoresJson).map(([dim, rec]) => [dim, rec.normalized])
      )
    : null;

  const signals: RecommendationSignals = {
    riasecScores: riasecNormalized,
    riasecTopCode: latestRiasec?.topCode ?? null,
    fieldOfInterest: profile?.fieldOfInterest ?? [],
    targetRole: profile?.targetRole ?? null,
    careerGoals: profile?.careerGoals ?? null,
    educationContext: profile?.educationContext ?? null,
    interests: prefs?.interestsJson ?? [],
    preferredFields: prefs?.preferredFieldsJson ?? [],
    preferredLocale: prefs?.locale ?? profile?.preferredLocale ?? "id-ID",
    skillSignals: skillProgressRows,
    practiceCareers: sessionRows,
    weights: prefs?.weightsJson ?? null
  };

  return { profile, latestRiasec, prefs, signals };
}

export async function generateCareerRecommendationsForUser(userId: string) {
  const { prefs, signals } = await loadRecommendationInputs(userId);
  const excludedSlugs = new Set([
    ...(prefs?.excludeCareerSlugsJson ?? []),
    ...(prefs?.hiddenCareerSlugsJson ?? [])
  ]);

  const careers = await db
    .select()
    .from(careerCatalog)
    .where(eq(careerCatalog.lifecycleStatus, "published"));

  const careerSkillRows = await db
    .select({
      careerId: careerSkills.careerId,
      skillSlug: skills.slug
    })
    .from(careerSkills)
    .innerJoin(skills, eq(careerSkills.skillId, skills.id));

  const skillsByCareer = new Map<string, string[]>();
  for (const row of careerSkillRows) {
    const list = skillsByCareer.get(row.careerId) ?? [];
    list.push(row.skillSlug);
    skillsByCareer.set(row.careerId, list);
  }

  const eligibleCareers: RecommendationCareerInput[] = careers
    .filter((c) => !excludedSlugs.has(c.slug))
    .map((c) => ({
      id: c.id,
      slug: c.slug,
      title: c.title,
      field: c.field,
      description: c.description,
      tasks: c.tasksJson,
      fieldTags: c.fieldTagsJson,
      riasecTags: c.riasecTagsJson,
      educationPaths: c.educationPathsJson,
      experienceLevels: c.experienceLevelsJson,
      locale: c.locale,
      requiredSkillSlugs: skillsByCareer.get(c.id) ?? []
    }));

  const scored = scoreCareers(eligibleCareers, signals);

  return db.transaction(async (tx) => {
    const [run] = await tx
      .insert(careerRecommendationRuns)
      .values({
        userId,
        status: "completed",
        algorithmVersion: RECOMMENDATION_ALGORITHM_VERSION,
        inputSnapshotJson: {
          has_riasec: Boolean(signals.riasecScores),
          riasec_top_code: signals.riasecTopCode,
          target_role: signals.targetRole,
          preferred_locale: signals.preferredLocale,
          skill_signal_count: signals.skillSignals.length,
          practice_count: signals.practiceCareers.length
        }
      })
      .returning();
    if (!run) throw new Error("Failed to create career recommendation run.");

    const insertedRecs = [];
    for (let i = 0; i < scored.length; i += 1) {
      const item = scored[i];
      if (!item) continue;
      const [rec] = await tx
        .insert(careerRecommendations)
        .values({
          runId: run.id,
          userId,
          careerId: item.career.id,
          rank: i + 1,
          relevanceScore: item.relevance_score,
          reasonCodesJson: item.reason_codes,
          factorsJson: item.factors,
          unknownsJson: item.unknowns
        })
        .returning();
      if (rec) insertedRecs.push(rec);
    }

    return { run, recommendations: insertedRecs, scoredCount: scored.length };
  });
}

async function executePreparationSteps(
  run: RunRow,
  userId: string,
  options: { simulateFailStep?: string; requestId: string; actorRole: string; isRetry?: boolean }
) {
  const existingSteps = await db
    .select()
    .from(preparationSteps)
    .where(eq(preparationSteps.runId, run.id))
    .orderBy(asc(preparationSteps.stepOrder));

  const stepByKey = new Map(existingSteps.map((s) => [s.stepKey, s]));
  const contextSnapshot: Record<string, unknown> = { ...(run.contextSnapshotJson ?? {}) };
  let latestRiasecId: string | null = null;
  let hasFailed = false;
  let lastErrorCode: string | null = null;

  const runStep = async (
    stepKey: string,
    fn: () => Promise<Record<string, unknown>>
  ) => {
    const step = stepByKey.get(stepKey);
    if (!step) return;
    if (step.status === "completed") return;

    const now = new Date();
    await db
      .update(preparationSteps)
      .set({
        status: "processing",
        retryCount: options.isRetry ? step.retryCount + 1 : step.retryCount,
        startedAt: step.startedAt ?? now,
        errorCode: null,
        updatedAt: now
      })
      .where(eq(preparationSteps.id, step.id));

    try {
      if (!env.isProduction && options.simulateFailStep === stepKey) {
        throw new AppError("STEP_SIMULATED_FAILURE", 500, `Simulated failure on step ${stepKey}.`, {
          retryable: true
        });
      }
      const metadata = await fn();
      const finishedAt = new Date();
      await db
        .update(preparationSteps)
        .set({
          status: "completed",
          progressMetadataJson: metadata,
          errorCode: null,
          completedAt: finishedAt,
          updatedAt: finishedAt
        })
        .where(eq(preparationSteps.id, step.id));
    } catch (error) {
      hasFailed = true;
      const code = error instanceof AppError ? error.code : "PREPARATION_STEP_FAILED";
      lastErrorCode = code;
      await db
        .update(preparationSteps)
        .set({
          status: "failed",
          errorCode: code,
          progressMetadataJson: {
            failed_reason: error instanceof Error ? error.message : "Unknown step error"
          },
          updatedAt: new Date()
        })
        .where(eq(preparationSteps.id, step.id));
    }
  };

  // Step 1: Profile context
  await runStep("profile_context", async () => {
    const { profile, latestRiasec, prefs } = await loadRecommendationInputs(userId);
    if (!profile) {
      throw new AppError("PROFILE_NOT_FOUND", 404, "User profile was not found.");
    }
    latestRiasecId = latestRiasec?.id ?? null;
    contextSnapshot.profile_context = {
      user_category: profile.userCategory,
      experience_level: profile.experienceLevel,
      target_role: profile.targetRole,
      preferred_locale: profile.preferredLocale,
      has_riasec: Boolean(latestRiasec),
      riasec_top_code: latestRiasec?.topCode ?? null,
      has_career_preferences: Boolean(prefs)
    };
    return {
      status_detail: "loaded",
      has_riasec: Boolean(latestRiasec),
      target_role: profile.targetRole ?? null,
      preferred_locale: profile.preferredLocale
    };
  });

  // Step 2: Career data cache check
  if (!hasFailed) {
    await runStep("career_data", async () => {
      const now = new Date();
      const catalogRows = await db
        .select({
          id: careerCatalog.id,
          expiresAt: careerCatalog.expiresAt,
          source: careerCatalog.source,
          sourceVersion: careerCatalog.sourceVersion
        })
        .from(careerCatalog)
        .where(eq(careerCatalog.lifecycleStatus, "published"));

      const freshCount = catalogRows.filter((row) => row.expiresAt > now).length;
      const cacheStatus =
        catalogRows.length === 0
          ? "cache_miss"
          : freshCount === catalogRows.length
            ? "cache_hit"
            : "stale";

      contextSnapshot.career_data = {
        cache_status: cacheStatus,
        catalog_count: catalogRows.length,
        fresh_count: freshCount
      };
      return {
        cache_status: cacheStatus,
        catalog_count: catalogRows.length,
        fresh_count: freshCount
      };
    });
  }

  // Step 3: Recommendation setup
  if (!hasFailed) {
    await runStep("recommendation_setup", async () => {
      const result = await generateCareerRecommendationsForUser(userId);
      contextSnapshot.recommendation_setup = {
        recommendation_run_id: result.run.id,
        recommendation_count: result.scoredCount,
        algorithm_version: RECOMMENDATION_ALGORITHM_VERSION
      };
      return {
        recommendation_run_id: result.run.id,
        recommendation_count: result.scoredCount,
        algorithm_version: RECOMMENDATION_ALGORITHM_VERSION
      };
    });
  }

  // Step 4: Interview setup
  if (!hasFailed) {
    await runStep("interview_setup", async () => {
      const eligibleRubricStatuses = env.isProduction
        ? (["approved"] as const)
        : (["test_fixture", "approved", "pending_approval"] as const);
      const rubrics = await db
        .select()
        .from(rubricVersions)
        .where(inArray(rubricVersions.status, [...eligibleRubricStatuses]));
      const activeRubric =
        rubrics.find((r) => r.scoringEnabled) ?? rubrics[0] ?? null;

      const questions = await db
        .select({ id: questionBank.id, locale: questionBank.locale })
        .from(questionBank)
        .where(eq(questionBank.lifecycleStatus, "published"));

      contextSnapshot.interview_setup = {
        published_question_count: questions.length,
        rubric_version: activeRubric?.version ?? null,
        scoring_enabled: activeRubric?.scoringEnabled ?? false
      };
      return {
        published_question_count: questions.length,
        rubric_version: activeRubric?.version ?? null,
        scoring_enabled: activeRubric?.scoringEnabled ?? false
      };
    });
  }

  // Step 5: Asset/model readiness
  if (!hasFailed) {
    await runStep("asset_model_readiness", async () => {
      const manifests = await db.select().from(modelManifests);
      const aiConfigured = Boolean(env.AI_SERVICE_BASE_URL && env.AI_SERVICE_API_KEY);
      const readiness =
        manifests.length > 0 && aiConfigured
          ? "available"
          : manifests.length > 0
            ? "client_action_required"
            : "unavailable";

      contextSnapshot.asset_model_readiness = {
        readiness,
        ai_service_configured: aiConfigured,
        manifest_count: manifests.length,
        manifests: manifests.map((m) => ({
          manifest_version: m.manifestVersion,
          artifact_type: m.artifactType,
          approval_status: m.approvalStatus,
          license: m.license
        }))
      };
      return {
        readiness,
        ai_service_configured: aiConfigured,
        manifest_count: manifests.length
      };
    });
  }

  // Step 6: Finalize
  let snapshotId = run.personalizationSnapshotId;
  if (!hasFailed) {
    await runStep("finalize", async () => {
      const [snapshot] = await db
        .insert(personalizationSnapshots)
        .values({
          userId,
          riasecAttemptId: latestRiasecId,
          algorithmVersion: PERSONALIZATION_ALGORITHM_VERSION,
          contextJson: contextSnapshot
        })
        .returning();
      if (!snapshot) throw new Error("Failed to save personalization snapshot.");
      snapshotId = snapshot.id;

      await db
        .update(userProfiles)
        .set({ preparationCompletedAt: new Date(), updatedAt: new Date() })
        .where(eq(userProfiles.userId, userId));

      return {
        personalization_snapshot_id: snapshot.id,
        preparation_done: true
      };
    });
  }

  const finalStatus = hasFailed ? "failed" : "completed";
  const [updatedRun] = await db
    .update(preparationRuns)
    .set({
      status: finalStatus,
      contextSnapshotJson: contextSnapshot,
      personalizationSnapshotId: snapshotId,
      errorCode: hasFailed ? lastErrorCode : null,
      completedAt: hasFailed ? null : new Date(),
      updatedAt: new Date()
    })
    .where(eq(preparationRuns.id, run.id))
    .returning();

  const updatedSteps = await db
    .select()
    .from(preparationSteps)
    .where(eq(preparationSteps.runId, run.id))
    .orderBy(asc(preparationSteps.stepOrder));

  await writeAuditLog({
    actorUserId: userId,
    actorRole: options.actorRole,
    action: options.isRetry ? "personalization.retried" : "personalization.prepared",
    entityType: "preparation_run",
    entityId: run.id,
    metadata: { status: finalStatus, error_code: lastErrorCode },
    requestId: options.requestId
  });
  await recordActivity(userId);

  return { run: updatedRun ?? run, steps: updatedSteps };
}

const STEP_DEFINITIONS = [
  { key: "profile_context", order: 1 },
  { key: "career_data", order: 2 },
  { key: "recommendation_setup", order: 3 },
  { key: "interview_setup", order: 4 },
  { key: "asset_model_readiness", order: 5 },
  { key: "finalize", order: 6 }
] as const;

export async function startOrReusePreparation(
  userId: string,
  options: {
    idempotencyKey: string | null;
    force?: boolean;
    simulateFailStep?: string;
    requestId: string;
    actorRole: string;
  }
) {
  if (options.idempotencyKey) {
    const [existingByKey] = await db
      .select()
      .from(preparationRuns)
      .where(
        and(
          eq(preparationRuns.userId, userId),
          eq(preparationRuns.idempotencyKey, options.idempotencyKey)
        )
      )
      .limit(1);
    if (existingByKey) {
      const steps = await db
        .select()
        .from(preparationSteps)
        .where(eq(preparationSteps.runId, existingByKey.id))
        .orderBy(asc(preparationSteps.stepOrder));
      return { run: existingByKey, steps, cached: true };
    }
  }

  const { profile, latestRiasec, prefs } = await loadRecommendationInputs(userId);
  const fingerprint = hashObject({
    userCategory: profile?.userCategory ?? null,
    experienceLevel: profile?.experienceLevel ?? null,
    targetRole: profile?.targetRole ?? null,
    fieldOfInterest: profile?.fieldOfInterest ?? [],
    careerGoals: profile?.careerGoals ?? null,
    preferredLocale: profile?.preferredLocale ?? "id-ID",
    riasecAttemptId: latestRiasec?.id ?? null,
    prefsInterests: prefs?.interestsJson ?? [],
    prefsFields: prefs?.preferredFieldsJson ?? []
  });

  if (!options.force && !options.simulateFailStep) {
    const [cachedRun] = await db
      .select()
      .from(preparationRuns)
      .where(
        and(
          eq(preparationRuns.userId, userId),
          eq(preparationRuns.contextFingerprint, fingerprint),
          eq(preparationRuns.status, "completed")
        )
      )
      .orderBy(desc(preparationRuns.completedAt))
      .limit(1);
    if (cachedRun) {
      const steps = await db
        .select()
        .from(preparationSteps)
        .where(eq(preparationSteps.runId, cachedRun.id))
        .orderBy(asc(preparationSteps.stepOrder));
      return { run: cachedRun, steps, cached: true };
    }
  }

  const createdRun = await db.transaction(async (tx) => {
    const [run] = await tx
      .insert(preparationRuns)
      .values({
        userId,
        status: "processing",
        contextFingerprint: fingerprint,
        contextSnapshotJson: {},
        idempotencyKey: options.idempotencyKey
      })
      .returning();
    if (!run) throw new Error("Failed to create preparation run.");

    for (const def of STEP_DEFINITIONS) {
      await tx.insert(preparationSteps).values({
        runId: run.id,
        userId,
        stepKey: def.key,
        stepOrder: def.order,
        status: "pending",
        progressMetadataJson: {}
      });
    }
    return run;
  });

  const executed = await executePreparationSteps(createdRun, userId, {
    simulateFailStep: options.simulateFailStep,
    requestId: options.requestId,
    actorRole: options.actorRole
  });

  return { run: executed.run, steps: executed.steps, cached: false };
}

export async function getPreparationRunById(userId: string, runId: string) {
  const [run] = await db
    .select()
    .from(preparationRuns)
    .where(and(eq(preparationRuns.id, runId), eq(preparationRuns.userId, userId)))
    .limit(1);

  if (!run) {
    throw new AppError("PREPARATION_RUN_NOT_FOUND", 404, "Preparation run was not found.");
  }

  const steps = await db
    .select()
    .from(preparationSteps)
    .where(eq(preparationSteps.runId, run.id))
    .orderBy(asc(preparationSteps.stepOrder));

  return { run, steps };
}

export async function retryPreparationRun(
  userId: string,
  runId: string,
  context: { requestId: string; actorRole: string }
) {
  const { run, steps } = await getPreparationRunById(userId, runId);
  if (run.status === "completed") {
    return { run, steps, retried: false };
  }

  await db
    .update(preparationRuns)
    .set({ status: "processing", errorCode: null, updatedAt: new Date() })
    .where(eq(preparationRuns.id, run.id));

  const executed = await executePreparationSteps(run, userId, {
    requestId: context.requestId,
    actorRole: context.actorRole,
    isRetry: true
  });

  return { run: executed.run, steps: executed.steps, retried: true };
}

export async function getDashboardData(userId: string) {
  const [routing, profileRows, latestRiasecRows, targetCareerRows, latestRecRunRows, skillRows, sessionRows, activityRows] =
    await Promise.all([
      getRoutingState(userId),
      db.select().from(userProfiles).where(eq(userProfiles.userId, userId)).limit(1),
      db
        .select()
        .from(riasecAttempts)
        .where(and(eq(riasecAttempts.userId, userId), eq(riasecAttempts.status, "submitted")))
        .orderBy(desc(riasecAttempts.submittedAt))
        .limit(1),
      db
        .select({
          careerId: careerCatalog.id,
          slug: careerCatalog.slug,
          title: careerCatalog.title,
          field: careerCatalog.field,
          isPrimary: userTargetCareers.isPrimary
        })
        .from(userTargetCareers)
        .innerJoin(careerCatalog, eq(userTargetCareers.careerId, careerCatalog.id))
        .where(eq(userTargetCareers.userId, userId)),
      db
        .select()
        .from(careerRecommendationRuns)
        .where(eq(careerRecommendationRuns.userId, userId))
        .orderBy(desc(careerRecommendationRuns.generatedAt))
        .limit(1),
      db
        .select({ status: userSkillProgress.status })
        .from(userSkillProgress)
        .where(eq(userSkillProgress.userId, userId)),
      db
        .select()
        .from(interviewSessions)
        .where(eq(interviewSessions.userId, userId))
        .orderBy(desc(interviewSessions.createdAt))
        .limit(5),
      db
        .select({ activityDate: userActivityDays.activityDate, activityCount: userActivityDays.activityCount })
        .from(userActivityDays)
        .where(eq(userActivityDays.userId, userId))
        .orderBy(desc(userActivityDays.activityDate))
    ]);

  const profile = profileRows[0] ?? null;
  const latestRiasec = latestRiasecRows[0] ?? null;
  const latestRecRun = latestRecRunRows[0] ?? null;

  let topRecommendations: Array<{
    id: string;
    career_slug: string;
    career_title: string;
    field: string;
    rank: number;
    relevance_score: number;
    reason_codes: string[];
    unknowns: string[];
  }> = [];

  if (latestRecRun) {
    const recRows = await db
      .select({
        id: careerRecommendations.id,
        rank: careerRecommendations.rank,
        relevanceScore: careerRecommendations.relevanceScore,
        reasonCodesJson: careerRecommendations.reasonCodesJson,
        unknownsJson: careerRecommendations.unknownsJson,
        careerSlug: careerCatalog.slug,
        careerTitle: careerCatalog.title,
        field: careerCatalog.field
      })
      .from(careerRecommendations)
      .innerJoin(careerCatalog, eq(careerRecommendations.careerId, careerCatalog.id))
      .where(
        and(
          eq(careerRecommendations.runId, latestRecRun.id),
          eq(careerRecommendations.userId, userId),
          isNull(careerRecommendations.hiddenAt)
        )
      )
      .orderBy(asc(careerRecommendations.rank))
      .limit(3);

    topRecommendations = recRows.map((r) => ({
      id: r.id,
      career_slug: r.careerSlug,
      career_title: r.careerTitle,
      field: r.field,
      rank: r.rank,
      relevance_score: r.relevanceScore,
      reason_codes: r.reasonCodesJson,
      unknowns: r.unknownsJson
    }));
  }

  const skillSummary = {
    total_tracked: skillRows.length,
    todo: skillRows.filter((s) => s.status === "todo").length,
    learning: skillRows.filter((s) => s.status === "learning").length,
    done: skillRows.filter((s) => s.status === "done").length
  };

  const completedSessionsCount = sessionRows.filter((s) => s.status === "completed").length;

  // Compute private streak truthfully from user_activity_days
  let currentStreakDays = 0;
  if (activityRows.length > 0) {
    const dates = activityRows.map((r) => r.activityDate);
    currentStreakDays = 1;
    for (let i = 1; i < dates.length; i += 1) {
      const prev = new Date(`${dates[i - 1]}T00:00:00Z`);
      const curr = new Date(`${dates[i]}T00:00:00Z`);
      const diffDays = Math.round((prev.getTime() - curr.getTime()) / (24 * 60 * 60 * 1000));
      if (diffDays === 1) {
        currentStreakDays += 1;
      } else {
        break;
      }
    }
  }

  return {
    routing,
    profile_summary: {
      user_category: profile?.userCategory ?? null,
      experience_level: profile?.experienceLevel ?? null,
      target_role: profile?.targetRole ?? null,
      preferred_locale: profile?.preferredLocale ?? "id-ID"
    },
    riasec_summary: latestRiasec
      ? {
          attempt_id: latestRiasec.id,
          instrument_version: latestRiasec.instrumentVersion,
          top_code: latestRiasec.topCode,
          submitted_at: latestRiasec.submittedAt?.toISOString() ?? null,
          exploratory: true
        }
      : null,
    target_careers: targetCareerRows.map((t) => ({
      career_id: t.careerId,
      slug: t.slug,
      title: t.title,
      field: t.field,
      is_primary: t.isPrimary
    })),
    recommendations: topRecommendations,
    skill_summary: skillSummary,
    interview_summary: {
      total_sessions: sessionRows.length,
      completed_sessions: completedSessionsCount,
      recent_sessions: sessionRows.map((s) => ({
        id: s.id,
        career_slug: s.careerSlug,
        target_role: s.targetRole,
        modality: s.modality,
        total_questions: s.totalQuestions,
        status: s.status,
        created_at: s.createdAt.toISOString(),
        completed_at: s.completedAt?.toISOString() ?? null
      }))
    },
    private_activity: {
      active_days_count: activityRows.length,
      current_streak_days: currentStreakDays
    },
    is_empty_state:
      sessionRows.length === 0 && skillRows.length === 0 && targetCareerRows.length === 0
  };
}
