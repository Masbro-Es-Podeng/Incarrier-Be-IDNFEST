import { z } from "zod";
import { env } from "../config/env.js";
import { logger } from "../observability/logger.js";

export const aiDimensionInputSchema = z.enum([
  "situation",
  "task",
  "action",
  "result",
  "relevance",
  "clarity"
]);

export const aiEvidenceStatusSchema = z.enum([
  "EVIDENCE_FOUND",
  "NOT_MENTIONED",
  "AMBIGUOUS",
  "NOT_APPLICABLE"
]);

export const aiEvidenceExtractionRequestSchema = z
  .object({
    request_id: z.string().min(1),
    session_id: z.string().min(1),
    turn_id: z.string().min(1),
    attempt_id: z.string().min(1),
    target_role: z.string().min(1),
    company_name: z.string().nullable().optional(),
    job_description: z.string().nullable().optional(),
    experience_level: z.string().optional(),
    interview_type: z.string().optional(),
    question: z.string().min(1),
    locale: z.string().min(2),
    transcript: z.string().min(1),
    transcript_version: z.number().int().positive(),
    question_version: z.string().min(1),
    rubric_version: z.string().min(1),
    model_manifest_version: z.string().min(1),
    dimensions: z.array(aiDimensionInputSchema).min(1)
  })
  .strict();

export const aiEvidenceItemSchema = z
  .object({
    dimension: z.enum([
      "situation",
      "task",
      "action",
      "result",
      "relevance",
      "clarity",
      "SITUATION",
      "TASK",
      "ACTION",
      "RESULT",
      "RELEVANCE",
      "COMMUNICATION_CLARITY"
    ]),
    status: aiEvidenceStatusSchema,
    quote: z.string().nullable().optional(),
    start_offset: z.number().int().min(0).nullable().optional(),
    end_offset: z.number().int().min(0).nullable().optional(),
    confidence: z.number().min(0).max(1).nullable().optional(),
    rationale: z.string().nullable().optional()
  })
  .strict();

/**
 * Supports the existing v1 evidence-extraction response while also accepting
 * optional AI/ML-computed evaluation fields (overall_score, dimension_scores,
 * strengths, weaknesses, star_analysis, evaluation_version) once agreed with AI/ML.
 */
export const aiEvidenceExtractionResponseSchema = z
  .object({
    request_id: z.string().min(1),
    extraction_status: z.enum(["COMPLETED", "INSUFFICIENT_EVIDENCE", "PARTIAL"]),
    evidence: z.array(aiEvidenceItemSchema),
    missing_aspects: z.array(z.string()).default([]),
    feedback_draft: z.string().nullable().optional(),
    improvement_tips: z.array(z.string()).optional(),
    improved_example: z.string().nullable().optional(),
    model_manifest_version: z.string().min(1),
    prompt_version: z.string().nullable().optional(),
    overall_score: z.number().min(0).max(100).nullable().optional(),
    dimension_scores: z.record(z.string(), z.number().min(0).max(100).nullable()).optional(),
    strengths: z.array(z.string()).optional(),
    weaknesses: z.array(z.string()).optional(),
    star_analysis: z.record(z.string(), z.unknown()).nullable().optional(),
    evaluation_version: z.string().nullable().optional()
  })
  .strict();

export const aiGenerateQuestionsRequestSchema = z
  .object({
    request_id: z.string().min(1),
    session_id: z.string().min(1),
    target_role: z.string().min(1),
    company_name: z.string().nullable().optional(),
    job_description: z.string().nullable().optional(),
    experience_level: z.string().min(1),
    interview_type: z.string().min(1),
    locale: z.string().min(2),
    total_questions: z.number().int().min(1).max(30),
    additional_context: z.string().nullable().optional(),
    candidate_profile: z
      .object({
        education_context: z.string().nullable().optional(),
        major: z.string().nullable().optional(),
        work_experience: z.string().nullable().optional(),
        organization_experience: z.string().nullable().optional(),
        project_experience: z.string().nullable().optional(),
        highlighted_skills: z.array(z.string()).optional()
      })
      .optional()
  })
  .strict();

export const aiGeneratedQuestionItemSchema = z
  .object({
    turn_order: z.number().int().positive(),
    question_text: z.string().min(1),
    question_type: z
      .enum([
        "introduction",
        "motivation",
        "experience",
        "problem_solving",
        "collaboration",
        "communication",
        "ethics_safety",
        "situational"
      ])
      .default("experience"),
    level: z.enum(["entry", "junior", "intermediate", "senior"]).default("entry"),
    probes: z.array(z.string()).default([]),
    competency_tags: z.array(z.string()).default([]),
    question_version: z.string().nullable().optional(),
    is_follow_up: z.boolean().default(false)
  })
  .strict();

export const aiGenerateQuestionsResponseSchema = z
  .object({
    request_id: z.string().min(1),
    questions: z.array(aiGeneratedQuestionItemSchema).min(1),
    model_manifest_version: z.string().nullable().optional(),
    prompt_version: z.string().nullable().optional()
  })
  .strict();

export const aiConversationHistoryItemSchema = z
  .object({
    turn_id: z.string().min(1),
    turn_order: z.number().int().positive(),
    question_text: z.string().min(1),
    question_type: z.string().min(1),
    is_follow_up: z.boolean(),
    parent_turn_id: z.string().nullable(),
    transcript: z.string().nullable(),
    evaluation_status: z.string().nullable(),
    evaluation_summary: z.string().nullable(),
    overall_score: z.number().min(0).max(100).nullable(),
    missing_aspects: z.array(z.string()),
    relevant_evidence: z.array(
      z
        .object({
          dimension: z.string().min(1),
          quote: z.string().min(1),
          rationale: z.string().nullable()
        })
        .strict()
    )
  })
  .strict();

/**
 * Proposed contract for adaptive single-question generation (AI/ML FastAPI).
 * Requires confirmation and implementation by the AI/ML team.
 */
export const aiNextQuestionRequestSchema = z
  .object({
    request_id: z.string().min(1),
    session_id: z.string().min(1),
    locale: z.string().min(2),
    max_questions: z.number().int().min(1).max(30),
    current_question_count: z.number().int().min(0).max(30),
    interview_context: z
      .object({
        target_role: z.string().min(1),
        company_name: z.string().nullable(),
        job_description: z.string().nullable(),
        experience_level: z.string().min(1),
        interview_type: z.string().min(1),
        additional_context: z.string().nullable()
      })
      .strict(),
    candidate_profile: z
      .object({
        education_context: z.string().nullable(),
        major: z.string().nullable(),
        work_experience: z.string().nullable(),
        organization_experience: z.string().nullable(),
        project_experience: z.string().nullable(),
        highlighted_skills: z.array(z.string())
      })
      .strict(),
    conversation_history: z.array(aiConversationHistoryItemSchema)
  })
  .strict();

export const aiNextQuestionItemSchema = z
  .object({
    question_text: z.string().trim().min(1),
    question_type: z.enum([
      "introduction",
      "motivation",
      "experience",
      "problem_solving",
      "collaboration",
      "communication",
      "ethics_safety",
      "situational"
    ]),
    level: z.enum(["entry", "junior", "intermediate", "senior"]),
    competency_tags: z.array(z.string().trim().min(1)),
    probes: z.array(z.string().trim().min(1)),
    is_follow_up: z.boolean(),
    parent_turn_id: z.string().uuid().nullable().optional(),
    question_version: z.string().min(1).nullable().optional()
  })
  .strict();

export const aiNextQuestionResponseSchema = z
  .object({
    request_id: z.string().min(1),
    question: aiNextQuestionItemSchema,
    prompt_version: z.string().min(1).nullable().optional(),
    model_manifest_version: z.string().min(1).nullable().optional()
  })
  .strict();

export const aiSessionReportRequestSchema = z
  .object({
    request_id: z.string().min(1),
    session_id: z.string().min(1),
    target_role: z.string().min(1),
    company_name: z.string().nullable().optional(),
    experience_level: z.string().min(1),
    interview_type: z.string().min(1),
    locale: z.string().min(2),
    turns: z.array(
      z.object({
        turn_id: z.string().min(1),
        turn_order: z.number().int().positive(),
        question_text: z.string().min(1),
        transcript: z.string().nullable(),
        evaluation_status: z.string().nullable(),
        overall_score: z.number().nullable()
      })
    )
  })
  .strict();

export const aiSessionReportResponseSchema = z
  .object({
    request_id: z.string().min(1),
    overall_score: z.number().min(0).max(100).nullable().optional(),
    dimension_scores: z.record(z.string(), z.number().min(0).max(100).nullable()).default({}),
    strengths: z.array(z.string()).default([]),
    weaknesses: z.array(z.string()).default([]),
    improvement_suggestions: z.array(z.string()).default([]),
    summary_text: z.string().nullable().optional(),
    star_analysis: z.record(z.string(), z.unknown()).nullable().optional(),
    evaluation_version: z.string().nullable().optional(),
    model_manifest_version: z.string().nullable().optional()
  })
  .strict();

export type AiEvidenceExtractionRequest = z.infer<typeof aiEvidenceExtractionRequestSchema>;
export type AiEvidenceExtractionResponse = z.infer<typeof aiEvidenceExtractionResponseSchema>;
export type AiGenerateQuestionsRequest = z.infer<typeof aiGenerateQuestionsRequestSchema>;
export type AiGenerateQuestionsResponse = z.infer<typeof aiGenerateQuestionsResponseSchema>;
export type AiConversationHistoryItem = z.infer<typeof aiConversationHistoryItemSchema>;
export type AiNextQuestionRequest = z.infer<typeof aiNextQuestionRequestSchema>;
export type AiNextQuestionResponse = z.infer<typeof aiNextQuestionResponseSchema>;
export type AiSessionReportRequest = z.infer<typeof aiSessionReportRequestSchema>;
export type AiSessionReportResponse = z.infer<typeof aiSessionReportResponseSchema>;

export type AiServiceErrorCode =
  | "AI_SERVICE_NOT_CONFIGURED"
  | "AI_SERVICE_TIMEOUT"
  | "AI_SERVICE_UNREACHABLE"
  | "AI_SERVICE_HTTP_ERROR"
  | "AI_SERVICE_INVALID_RESPONSE";

export class AiServiceError extends Error {
  constructor(
    public readonly code: AiServiceErrorCode,
    message: string,
    public readonly statusCode?: number,
    public readonly retryable = false
  ) {
    super(message);
    this.name = "AiServiceError";
  }
}

function isTransientHttpStatus(status: number): boolean {
  return status === 429 || status === 502 || status === 503 || status === 504;
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export type AiServiceClientOptions = {
  baseUrl?: string;
  apiKey?: string;
  timeoutMs?: number;
  maxRetries?: number;
  retryBaseDelayMs?: number;
  fetchImpl?: typeof fetch;
};

async function postToAiService<TReq, TRes>(params: {
  path: string;
  requestSchema: z.ZodType<TReq, z.ZodTypeDef, unknown>;
  responseSchema: z.ZodType<TRes, z.ZodTypeDef, unknown>;
  input: TReq;
  metadata: { requestId: string; idempotencyKey: string };
  options?: AiServiceClientOptions;
}): Promise<TRes> {
  const validatedInput = params.requestSchema.parse(params.input);
  const options = params.options ?? {};
  const baseUrl = (
    options.baseUrl !== undefined ? options.baseUrl : (process.env.AI_SERVICE_BASE_URL ?? "")
  ).trim();
  const apiKey = (
    options.apiKey !== undefined ? options.apiKey : (process.env.AI_SERVICE_API_KEY ?? "")
  ).trim();
  const timeoutMs = options.timeoutMs ?? env.AI_SERVICE_TIMEOUT_MS;
  const maxRetries = options.maxRetries ?? env.AI_SERVICE_MAX_RETRIES;
  const retryBaseDelayMs = options.retryBaseDelayMs ?? env.AI_SERVICE_RETRY_BASE_DELAY_MS;
  const fetchImpl = options.fetchImpl ?? fetch;

  if (!baseUrl || !apiKey) {
    throw new AiServiceError(
      "AI_SERVICE_NOT_CONFIGURED",
      !baseUrl && !apiKey
        ? "AI_SERVICE_BASE_URL and AI_SERVICE_API_KEY are not configured."
        : !baseUrl
          ? "AI_SERVICE_BASE_URL is not configured."
          : "AI_SERVICE_API_KEY is not configured.",
      503,
      false
    );
  }

  let url: URL;
  try {
    url = new URL(params.path, baseUrl);
  } catch {
    throw new AiServiceError(
      "AI_SERVICE_NOT_CONFIGURED",
      "AI_SERVICE_BASE_URL is not a valid URL.",
      503,
      false
    );
  }
  let lastError: AiServiceError | null = null;

  for (let attempt = 0; attempt <= maxRetries; attempt += 1) {
    try {
      const response = await fetchImpl(url, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${apiKey}`,
          "X-Request-Id": params.metadata.requestId,
          "Idempotency-Key": params.metadata.idempotencyKey
        },
        body: JSON.stringify(validatedInput),
        signal: AbortSignal.timeout(timeoutMs)
      });

      if (!response.ok) {
        const retryable = isTransientHttpStatus(response.status);
        lastError = new AiServiceError(
          "AI_SERVICE_HTTP_ERROR",
          `AI service returned HTTP ${response.status}.`,
          response.status,
          retryable
        );
        if (retryable && attempt < maxRetries) {
          await sleep(retryBaseDelayMs * (attempt + 1));
          continue;
        }
        throw lastError;
      }

      let rawJson: unknown;
      try {
        rawJson = await response.json();
      } catch {
        throw new AiServiceError(
          "AI_SERVICE_INVALID_RESPONSE",
          "AI service returned malformed JSON.",
          502,
          false
        );
      }

      const parsed = params.responseSchema.safeParse(rawJson);
      if (!parsed.success) {
        logger.warn("ai_service_schema_mismatch", {
          request_id: params.metadata.requestId,
          path: params.path,
          issue_count: parsed.error.issues.length
        });
        throw new AiServiceError(
          "AI_SERVICE_INVALID_RESPONSE",
          "AI service response failed strict contract validation.",
          502,
          false
        );
      }

      return parsed.data;
    } catch (error) {
      if (error instanceof AiServiceError) {
        throw error;
      }
      const isTimeout =
        error instanceof Error &&
        (error.name === "TimeoutError" || error.name === "AbortError");
      lastError = new AiServiceError(
        isTimeout ? "AI_SERVICE_TIMEOUT" : "AI_SERVICE_UNREACHABLE",
        isTimeout ? "AI service request timed out." : "AI service is unreachable.",
        isTimeout ? 504 : 503,
        true
      );
      if (attempt < maxRetries) {
        await sleep(retryBaseDelayMs * (attempt + 1));
        continue;
      }
      throw lastError;
    }
  }

  throw (
    lastError ??
    new AiServiceError("AI_SERVICE_UNREACHABLE", "AI service call failed.", 503, true)
  );
}

/**
 * Backend -> External FastAPI AI/ML Service client.
 * Existing v1 contract: POST /internal/v1/evidence-extractions.
 * Never logs transcripts, job descriptions, API keys, or raw candidate content.
 */
export async function evaluateEvidenceWithAi(
  input: AiEvidenceExtractionRequest,
  metadata: { requestId: string; idempotencyKey: string },
  options: AiServiceClientOptions = {}
): Promise<AiEvidenceExtractionResponse> {
  return postToAiService({
    path: "/internal/v1/evidence-extractions",
    requestSchema: aiEvidenceExtractionRequestSchema,
    responseSchema: aiEvidenceExtractionResponseSchema,
    input,
    metadata,
    options
  });
}

/**
 * Proposed contract for adaptive single-turn interview question generation.
 * Calls POST /internal/v1/interview/next-question on the AI/ML FastAPI service.
 * Must be confirmed and implemented by the AI/ML team.
 */
export async function generateNextQuestionWithAi(
  input: AiNextQuestionRequest,
  metadata: { requestId: string; idempotencyKey: string },
  options: AiServiceClientOptions = {}
): Promise<AiNextQuestionResponse> {
  return postToAiService({
    path: "/internal/v1/interview/next-question",
    requestSchema: aiNextQuestionRequestSchema,
    responseSchema: aiNextQuestionResponseSchema,
    input,
    metadata,
    options
  });
}

/**
 * @deprecated Legacy batch question generation contract kept for reference/compatibility only.
 * New adaptive interview sessions use generateNextQuestionWithAi().
 */
export async function generateQuestionsWithAi(
  input: AiGenerateQuestionsRequest,
  metadata: { requestId: string; idempotencyKey: string },
  options: AiServiceClientOptions = {}
): Promise<AiGenerateQuestionsResponse> {
  return postToAiService({
    path: "/internal/v1/interview/questions",
    requestSchema: aiGenerateQuestionsRequestSchema,
    responseSchema: aiGenerateQuestionsResponseSchema,
    input,
    metadata,
    options
  });
}

/**
 * Proposed contract for AI/ML-driven session-level interview report generation.
 * Requires alignment with the AI/ML FastAPI service.
 */
export async function generateSessionReportWithAi(
  input: AiSessionReportRequest,
  metadata: { requestId: string; idempotencyKey: string },
  options: AiServiceClientOptions = {}
): Promise<AiSessionReportResponse> {
  return postToAiService({
    path: "/internal/v1/interview/reports",
    requestSchema: aiSessionReportRequestSchema,
    responseSchema: aiSessionReportResponseSchema,
    input,
    metadata,
    options
  });
}
