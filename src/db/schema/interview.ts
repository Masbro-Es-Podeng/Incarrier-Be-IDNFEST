import { sql } from "drizzle-orm";
import {
  boolean,
  check,
  index,
  integer,
  jsonb,
  pgTable,
  real,
  text,
  timestamp,
  uniqueIndex,
  uuid
} from "drizzle-orm/pg-core";
import { user } from "./auth.js";
import { careerCatalog, skills } from "./career.js";
import {
  attemptStatusEnum,
  evaluationDimensionEnum,
  evaluationStatusEnum,
  evidenceStatusEnum,
  experienceLevelEnum,
  interviewModalityEnum,
  interviewSessionStatusEnum,
  interviewSpeakerEnum,
  interviewTurnStatusEnum,
  interviewTypeEnum,
  lifecycleStatusEnum,
  questionLevelEnum,
  questionTypeEnum,
  reportStatusEnum,
  transcriptSourceEnum
} from "./enums.js";

export const interviewTargets = pgTable(
  "interview_targets",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    targetRole: text("target_role").notNull(),
    companyName: text("company_name"),
    jobDescription: text("job_description"),
    experienceLevel: experienceLevelEnum("experience_level").default("beginner").notNull(),
    interviewLanguage: text("interview_language").default("id-ID").notNull(),
    interviewType: interviewTypeEnum("interview_type").default("general").notNull(),
    additionalContext: text("additional_context"),
    isDefault: boolean("is_default").default(false).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull()
  },
  (table) => [
    index("interview_targets_user_idx").on(table.userId, table.createdAt)
  ]
);

export const questionBank = pgTable(
  "question_bank",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    questionCode: text("question_code").notNull(),
    version: integer("version").default(1).notNull(),
    careerId: uuid("career_id").references(() => careerCatalog.id, { onDelete: "set null" }),
    careerSlug: text("career_slug"),
    skillId: uuid("skill_id").references(() => skills.id, { onDelete: "set null" }),
    questionText: text("question_text").notNull(),
    probesJson: jsonb("probes_json").$type<string[]>().default([]).notNull(),
    competencyTagsJson: jsonb("competency_tags_json").$type<string[]>().default([]).notNull(),
    level: questionLevelEnum("level").default("entry").notNull(),
    questionType: questionTypeEnum("question_type").notNull(),
    locale: text("locale").default("id-ID").notNull(),
    owner: text("owner").notNull(),
    reviewer: text("reviewer"),
    reviewedAt: timestamp("reviewed_at", { withTimezone: true }),
    rubricVersion: text("rubric_version").notNull(),
    source: text("source").notNull(),
    lifecycleStatus: lifecycleStatusEnum("lifecycle_status").default("draft").notNull(),
    supersedesId: uuid("supersedes_id"),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull()
  },
  (table) => [
    uniqueIndex("question_bank_code_version_locale_uq").on(
      table.questionCode,
      table.version,
      table.locale
    ),
    index("question_bank_locale_status_idx").on(table.locale, table.lifecycleStatus),
    index("question_bank_career_idx").on(table.careerSlug, table.lifecycleStatus)
  ]
);

export const interviewSessions = pgTable(
  "interview_sessions",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    careerId: uuid("career_id").references(() => careerCatalog.id, { onDelete: "set null" }),
    careerSlug: text("career_slug"),
    interviewTargetId: uuid("interview_target_id").references(() => interviewTargets.id, {
      onDelete: "set null"
    }),
    targetRole: text("target_role").notNull(),
    companyName: text("company_name"),
    jobDescription: text("job_description"),
    interviewType: interviewTypeEnum("interview_type").default("general").notNull(),
    additionalContext: text("additional_context"),
    experienceLevel: experienceLevelEnum("experience_level").notNull(),
    locale: text("locale").default("id-ID").notNull(),
    modality: interviewModalityEnum("modality").notNull(),
    totalQuestions: integer("total_questions").notNull(),
    rubricVersion: text("rubric_version"),
    modelManifestVersion: text("model_manifest_version"),
    personalizationSnapshotJson: jsonb("personalization_snapshot_json")
      .$type<Record<string, unknown>>()
      .default({})
      .notNull(),
    status: interviewSessionStatusEnum("status").default("created").notNull(),
    idempotencyKey: text("idempotency_key"),
    startedAt: timestamp("started_at", { withTimezone: true }),
    pausedAt: timestamp("paused_at", { withTimezone: true }),
    completedAt: timestamp("completed_at", { withTimezone: true }),
    cancelledAt: timestamp("cancelled_at", { withTimezone: true }),
    failedAt: timestamp("failed_at", { withTimezone: true }),
    failureReason: text("failure_reason"),
    lastActivityAt: timestamp("last_activity_at", { withTimezone: true }).defaultNow().notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull()
  },
  (table) => [
    check(
      "interview_sessions_total_questions_check",
      sql`total_questions >= 1 and total_questions <= 30`
    ),
    uniqueIndex("interview_sessions_user_idempotency_uq").on(table.userId, table.idempotencyKey),
    index("interview_sessions_user_idx").on(table.userId, table.createdAt),
    index("interview_sessions_user_status_idx").on(table.userId, table.status)
  ]
);

export const interviewTurns = pgTable(
  "interview_turns",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    sessionId: uuid("session_id")
      .notNull()
      .references(() => interviewSessions.id, { onDelete: "cascade" }),
    turnOrder: integer("turn_order").notNull(),
    questionId: uuid("question_id").references(() => questionBank.id, { onDelete: "set null" }),
    questionVersion: text("question_version"),
    questionText: text("question_text").notNull(),
    speaker: interviewSpeakerEnum("speaker").default("interviewer").notNull(),
    isFollowUp: boolean("is_follow_up").default(false).notNull(),
    parentTurnId: uuid("parent_turn_id"),
    probesJson: jsonb("probes_json").$type<string[]>().default([]).notNull(),
    competencyTagsJson: jsonb("competency_tags_json").$type<string[]>().default([]).notNull(),
    questionType: questionTypeEnum("question_type").default("experience").notNull(),
    level: questionLevelEnum("level").default("entry").notNull(),
    integrationMetadataJson: jsonb("integration_metadata_json")
      .$type<Record<string, unknown>>()
      .default({})
      .notNull(),
    errorCode: text("error_code"),
    status: interviewTurnStatusEnum("status").default("pending").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
    completedAt: timestamp("completed_at", { withTimezone: true })
  },
  (table) => [
    uniqueIndex("interview_turns_session_order_uq").on(table.sessionId, table.turnOrder),
    index("interview_turns_session_idx").on(table.sessionId, table.turnOrder)
  ]
);

export const interviewTurnAttempts = pgTable(
  "interview_turn_attempts",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    turnId: uuid("turn_id")
      .notNull()
      .references(() => interviewTurns.id, { onDelete: "cascade" }),
    sessionId: uuid("session_id")
      .notNull()
      .references(() => interviewSessions.id, { onDelete: "cascade" }),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    attemptNumber: integer("attempt_number").notNull(),
    status: attemptStatusEnum("status").default("draft").notNull(),
    transcriptText: text("transcript_text").notNull(),
    transcriptOriginalText: text("transcript_original_text").notNull(),
    transcriptVersion: integer("transcript_version").default(1).notNull(),
    transcriptHash: text("transcript_hash").notNull(),
    transcriptSource: transcriptSourceEnum("transcript_source").notNull(),
    transcriptEdited: boolean("transcript_edited").default(false).notNull(),
    sttConfidence: real("stt_confidence"),
    idempotencyKey: text("idempotency_key"),
    lastErrorCode: text("last_error_code"),
    submittedAt: timestamp("submitted_at", { withTimezone: true }),
    evaluatedAt: timestamp("evaluated_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull()
  },
  (table) => [
    uniqueIndex("interview_turn_attempts_turn_number_uq").on(table.turnId, table.attemptNumber),
    uniqueIndex("interview_turn_attempts_user_idempotency_uq").on(
      table.userId,
      table.idempotencyKey
    ),
    index("interview_turn_attempts_turn_idx").on(table.turnId, table.attemptNumber),
    index("interview_turn_attempts_user_idx").on(table.userId)
  ]
);

export type DimensionResult = {
  level: number | null;
  evidence_status: "EVIDENCE_FOUND" | "NOT_MENTIONED" | "AMBIGUOUS" | "NOT_APPLICABLE";
  weight: number;
  evidence_count: number;
  max_score: number;
};

export type VerifiedEvidenceQuote = {
  dimension: "SITUATION" | "TASK" | "ACTION" | "RESULT" | "RELEVANCE" | "COMMUNICATION_CLARITY";
  quote: string;
  start_offset: number;
  end_offset: number;
  confidence: number | null;
  rationale: string | null;
};

export const turnEvaluations = pgTable(
  "turn_evaluations",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    attemptId: uuid("attempt_id")
      .notNull()
      .references(() => interviewTurnAttempts.id, { onDelete: "cascade" }),
    turnId: uuid("turn_id")
      .notNull()
      .references(() => interviewTurns.id, { onDelete: "cascade" }),
    sessionId: uuid("session_id")
      .notNull()
      .references(() => interviewSessions.id, { onDelete: "cascade" }),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    evaluationNumber: integer("evaluation_number").default(1).notNull(),
    status: evaluationStatusEnum("status").notNull(),
    overallScore: real("overall_score"),
    dimensionResultsJson: jsonb("dimension_results_json")
      .$type<Record<string, DimensionResult>>()
      .notNull(),
    evidenceQuotesJson: jsonb("evidence_quotes_json")
      .$type<VerifiedEvidenceQuote[]>()
      .default([])
      .notNull(),
    rejectedEvidenceJson: jsonb("rejected_evidence_json")
      .$type<Array<Record<string, unknown>>>()
      .default([])
      .notNull(),
    missingAspectsJson: jsonb("missing_aspects_json").$type<string[]>().default([]).notNull(),
    strengthsJson: jsonb("strengths_json").$type<string[]>().default([]).notNull(),
    weaknessesJson: jsonb("weaknesses_json").$type<string[]>().default([]).notNull(),
    improvementTipsJson: jsonb("improvement_tips_json").$type<string[]>().default([]).notNull(),
    improvedExample: text("improved_example"),
    feedbackJson: jsonb("feedback_json").$type<Record<string, unknown>>().default({}).notNull(),
    starAnalysisJson: jsonb("star_analysis_json").$type<Record<string, unknown> | null>(),
    sufficiencyReasonsJson: jsonb("sufficiency_reasons_json").$type<string[]>().default([]).notNull(),
    extractionJson: jsonb("extraction_json").$type<Record<string, unknown>>(),
    evaluatorSource: text("evaluator_source").notNull(),
    extractionStatus: text("extraction_status"),
    evaluationVersion: text("evaluation_version"),
    rubricVersion: text("rubric_version"),
    modelManifestVersion: text("model_manifest_version"),
    promptVersion: text("prompt_version"),
    transcriptVersion: integer("transcript_version").notNull(),
    transcriptHash: text("transcript_hash").notNull(),
    aiRequestId: text("ai_request_id"),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull()
  },
  (table) => [
    check(
      "turn_evaluations_overall_score_check",
      sql`overall_score is null or (overall_score >= 0 and overall_score <= 100)`
    ),
    uniqueIndex("turn_evaluations_attempt_number_uq").on(
      table.attemptId,
      table.evaluationNumber
    ),
    index("turn_evaluations_attempt_idx").on(table.attemptId, table.createdAt),
    index("turn_evaluations_session_idx").on(table.sessionId),
    index("turn_evaluations_user_idx").on(table.userId)
  ]
);

export const interviewReports = pgTable(
  "interview_reports",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    sessionId: uuid("session_id")
      .notNull()
      .unique()
      .references(() => interviewSessions.id, { onDelete: "cascade" }),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    targetRole: text("target_role").notNull(),
    status: reportStatusEnum("status").default("pending").notNull(),
    overallScore: real("overall_score"),
    dimensionScoresJson: jsonb("dimension_scores_json")
      .$type<Record<string, number | null>>()
      .default({})
      .notNull(),
    strengthsJson: jsonb("strengths_json").$type<string[]>().default([]).notNull(),
    weaknessesJson: jsonb("weaknesses_json").$type<string[]>().default([]).notNull(),
    improvementSuggestionsJson: jsonb("improvement_suggestions_json")
      .$type<string[]>()
      .default([])
      .notNull(),
    summaryText: text("summary_text"),
    starAnalysisJson: jsonb("star_analysis_json").$type<Record<string, unknown> | null>(),
    evidenceHighlightsJson: jsonb("evidence_highlights_json")
      .$type<Array<Record<string, unknown>>>()
      .default([])
      .notNull(),
    evaluationVersion: text("evaluation_version"),
    rubricVersion: text("rubric_version"),
    modelManifestVersion: text("model_manifest_version"),
    source: text("source").default("ai_service").notNull(),
    generatedAt: timestamp("generated_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull()
  },
  (table) => [
    check(
      "interview_reports_overall_score_check",
      sql`overall_score is null or (overall_score >= 0 and overall_score <= 100)`
    ),
    index("interview_reports_user_idx").on(table.userId, table.createdAt)
  ]
);

// Re-export enum references used by validation layers.
export const evaluationDimensionValues = evaluationDimensionEnum.enumValues;
export const evidenceStatusValues = evidenceStatusEnum.enumValues;
