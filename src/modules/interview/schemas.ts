import { z } from "zod";
import { experienceLevelSchema, supportedLocaleSchema } from "../identity/schemas.js";
import { interviewTypeSchema } from "../interview-targets/schemas.js";

export const questionTypeSchema = z.enum([
  "introduction",
  "motivation",
  "experience",
  "problem_solving",
  "collaboration",
  "communication",
  "ethics_safety",
  "situational"
]);

export const questionLevelSchema = z.enum(["entry", "junior", "intermediate", "senior"]);

export const createSessionSchema = z
  .object({
    interview_target_id: z.string().uuid().optional(),
    target_role: z.string().trim().min(1).max(160).optional(),
    company_name: z.string().trim().max(160).nullable().optional(),
    job_description: z.string().trim().max(10000).nullable().optional(),
    experience_level: experienceLevelSchema.optional(),
    locale: supportedLocaleSchema.optional(),
    interview_language: supportedLocaleSchema.optional(),
    interview_type: interviewTypeSchema.optional(),
    additional_context: z.string().trim().max(4000).nullable().optional(),
    modality: z.enum(["voice", "text"]).default("text"),
    total_questions: z.number().int().min(1).max(30).default(5),
    auto_start: z.boolean().default(false)
  })
  .strict();

export const startSessionSchema = z.object({}).strict();

export const nextQuestionSchema = z.object({}).strict();

export const createTurnSchema = z
  .object({
    turn_order: z.number().int().min(1).max(100).optional(),
    question_text: z.string().trim().min(1).max(4000),
    speaker: z.enum(["interviewer", "candidate", "system"]).default("interviewer"),
    is_follow_up: z.boolean().default(false),
    parent_turn_id: z.string().uuid().nullable().optional(),
    question_type: questionTypeSchema.default("experience"),
    level: questionLevelSchema.default("entry"),
    question_version: z.string().trim().min(1).max(120).nullable().optional(),
    probes: z.array(z.string().trim().min(1).max(400)).default([]),
    competency_tags: z.array(z.string().trim().min(1).max(80)).default([]),
    integration_metadata: z.record(z.string(), z.unknown()).default({})
  })
  .strict();

export const createAttemptSchema = z
  .object({
    transcript_text: z.string().trim().min(1).max(15000),
    transcript_source: z.enum(["voice", "text"]),
    stt_confidence: z.number().min(0).max(1).nullable().optional()
  })
  .strict();

export const editTranscriptSchema = z
  .object({
    transcript_text: z.string().trim().min(1).max(15000)
  })
  .strict();

export const submitAttemptSchema = z.object({}).strict();

export const evaluateSessionSchema = z
  .object({
    request_ai_report: z.boolean().default(true)
  })
  .strict();

export const realtimeAssessmentBodySchema = z
  .object({
    transcript: z.string().trim().min(1).max(6000),
    sequence_number: z.number().int().positive().max(100_000).optional(),
    telemetry: z
      .object({
        source_modality: z.enum(["voice", "text"]).default("text"),
        speaking_duration_seconds: z.number().min(0).max(3600).nullable().optional(),
        response_latency_ms: z.number().int().min(0).max(600_000).nullable().optional(),
        pause_count: z.number().int().min(0).max(1000).nullable().optional(),
        transcript_edited: z.boolean().default(false)
      })
      .strict()
      .optional()
  })
  .strict();

export type CreateSessionInput = z.infer<typeof createSessionSchema>;
export type CreateTurnInput = z.infer<typeof createTurnSchema>;
export type CreateAttemptInput = z.infer<typeof createAttemptSchema>;
export type EditTranscriptInput = z.infer<typeof editTranscriptSchema>;
export type RealtimeAssessmentBodyInput = z.infer<typeof realtimeAssessmentBodySchema>;
