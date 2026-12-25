import { pgEnum } from "drizzle-orm/pg-core";

export const consentTypeEnum = pgEnum("consent_type", [
  "microphone",
  "camera",
  "analytics",
  "research",
  "audio_storage"
]);

export const userCategoryEnum = pgEnum("user_category", [
  "fresh_graduate",
  "job_seeker",
  "beginner_no_experience",
  "other"
]);

export const experienceLevelEnum = pgEnum("experience_level", [
  "none",
  "beginner",
  "intermediate",
  "advanced"
]);

/**
 * @deprecated T-16 legacy enum (0 live table column references post-migration 0004).
 * Kept non-destructively until staging/production DROP TYPE approval & backup sign-off.
 */
export const lifecycleStatusEnum = pgEnum("lifecycle_status", [
  "draft",
  "review",
  "approved",
  "published",
  "retired"
]);

export const contentApprovalStatusEnum = pgEnum("content_approval_status", [
  "pending_approval",
  "approved",
  "retired",
  "test_fixture"
]);

export const questionTypeEnum = pgEnum("question_type", [
  "introduction",
  "motivation",
  "experience",
  "problem_solving",
  "collaboration",
  "communication",
  "ethics_safety",
  "situational"
]);

export const questionLevelEnum = pgEnum("question_level", [
  "entry",
  "junior",
  "intermediate",
  "senior"
]);

export const interviewModalityEnum = pgEnum("interview_modality", ["voice", "text"]);

export const interviewTypeEnum = pgEnum("interview_type", [
  "general",
  "hr",
  "behavioral",
  "technical",
  "case_study",
  "mixed"
]);

export const interviewSpeakerEnum = pgEnum("interview_speaker", [
  "interviewer",
  "candidate",
  "system"
]);

export const interviewSessionStatusEnum = pgEnum("interview_session_status", [
  "created",
  "in_progress",
  "paused",
  "completed",
  "cancelled",
  "failed"
]);

export const interviewTurnStatusEnum = pgEnum("interview_turn_status", [
  "pending",
  "evaluating",
  "evaluated",
  "failed"
]);

export const reportStatusEnum = pgEnum("report_status", [
  "pending",
  "processing",
  "completed",
  "failed"
]);

export const attemptStatusEnum = pgEnum("attempt_status", [
  "draft",
  "evaluating",
  "evaluated",
  "evaluation_failed"
]);

export const transcriptSourceEnum = pgEnum("transcript_source", ["voice", "text"]);

export const evaluationStatusEnum = pgEnum("evaluation_status", [
  "SUFFICIENT",
  "INSUFFICIENT_EVIDENCE"
]);

export const evaluationDimensionEnum = pgEnum("evaluation_dimension", [
  "SITUATION",
  "TASK",
  "ACTION",
  "RESULT",
  "RELEVANCE",
  "COMMUNICATION_CLARITY"
]);

export const evidenceStatusEnum = pgEnum("evidence_status", [
  "EVIDENCE_FOUND",
  "NOT_MENTIONED",
  "AMBIGUOUS",
  "NOT_APPLICABLE"
]);

export const manifestTypeEnum = pgEnum("manifest_type", [
  "evidence_extraction",
  "stt",
  "embedding",
  "llm",
  "tts"
]);
