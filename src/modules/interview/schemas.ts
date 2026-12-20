import { z } from "zod";
import { experienceLevelSchema } from "../identity/schemas.js";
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
    career_slug: z.string().trim().min(1).max(120).optional(),
    target_role: z.string().trim().min(1).max(160).optional(),
    company_name: z.string().trim().max(160).nullable().optional(),
    job_description: z.string().trim().max(10000).nullable().optional(),
    experience_level: experienceLevelSchema.optional(),
    locale: z.string().trim().min(2).max(20).optional(),
    interview_language: z.string().trim().min(2).max(20).optional(),
    interview_type: interviewTypeSchema.optional(),
    additional_context: z.string().trim().max(4000).nullable().optional(),
    modality: z.enum(["voice", "text"]).default("text"),
    total_questions: z.number().int().min(1).max(30).default(5),
    /**
     * @deprecated New sessions are always AI-only adaptive and ignore this field.
     * "question_bank" is no longer accepted for new user sessions.
     */
    question_source: z.enum(["auto", "ai", "deferred", "ai_adaptive"]).optional(),
    auto_start: z.boolean().default(false)
  })
  .strict();

export const startSessionSchema = z
  .object({
    /** @deprecated Ignored for adaptive sessions; questions are requested via POST /next-question. */
    request_ai_questions: z.boolean().optional()
  })
  .strict();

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

export const submitAttemptSchema = z
  .object({
    allow_fallback_on_ai_error: z.boolean().optional()
  })
  .strict();

export const evaluateSessionSchema = z
  .object({
    request_ai_report: z.boolean().default(true)
  })
  .strict();

export type CreateSessionInput = z.infer<typeof createSessionSchema>;
export type CreateTurnInput = z.infer<typeof createTurnSchema>;
export type CreateAttemptInput = z.infer<typeof createAttemptSchema>;
export type EditTranscriptInput = z.infer<typeof editTranscriptSchema>;
