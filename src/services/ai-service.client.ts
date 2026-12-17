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
    prompt_version: z.string().nullable().optional()
  })
  .strict();

export type AiEvidenceExtractionRequest = z.infer<typeof aiEvidenceExtractionRequestSchema>;
export type AiEvidenceExtractionResponse = z.infer<typeof aiEvidenceExtractionResponseSchema>;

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

/**
 * Backend -> External FastAPI AI/ML Service client.
 * Implements Blueprint v3.1 section 10: POST /internal/v1/evidence-extractions.
 * Never logs transcripts, API keys, or raw candidate content.
 */
export async function evaluateEvidenceWithAi(
  input: AiEvidenceExtractionRequest,
  metadata: { requestId: string; idempotencyKey: string },
  options: AiServiceClientOptions = {}
): Promise<AiEvidenceExtractionResponse> {
  const validatedInput = aiEvidenceExtractionRequestSchema.parse(input);
  const baseUrl = options.baseUrl ?? process.env.AI_SERVICE_BASE_URL ?? env.AI_SERVICE_BASE_URL;
  const apiKey = options.apiKey ?? process.env.AI_SERVICE_API_KEY ?? env.AI_SERVICE_API_KEY;
  const timeoutMs = options.timeoutMs ?? env.AI_SERVICE_TIMEOUT_MS;
  const maxRetries = options.maxRetries ?? env.AI_SERVICE_MAX_RETRIES;
  const retryBaseDelayMs = options.retryBaseDelayMs ?? env.AI_SERVICE_RETRY_BASE_DELAY_MS;
  const fetchImpl = options.fetchImpl ?? fetch;

  if (!apiKey) {
    throw new AiServiceError(
      "AI_SERVICE_NOT_CONFIGURED",
      "AI_SERVICE_API_KEY is not configured.",
      503,
      false
    );
  }

  const url = new URL("/internal/v1/evidence-extractions", baseUrl);
  let lastError: AiServiceError | null = null;

  for (let attempt = 0; attempt <= maxRetries; attempt += 1) {
    try {
      const response = await fetchImpl(url, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${apiKey}`,
          "X-Request-Id": metadata.requestId,
          "Idempotency-Key": metadata.idempotencyKey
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

      const parsed = aiEvidenceExtractionResponseSchema.safeParse(rawJson);
      if (!parsed.success) {
        logger.warn("ai_service_schema_mismatch", {
          request_id: metadata.requestId,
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
